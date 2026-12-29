// @vitest-environment node
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import { seedDocuments } from '@/lib/content/journal'
import { localPath } from '@/lib/i18n'
import { homeMetadata } from '@/lib/seo'
import { mainInput, resolvedPage, sharingIndex, siteInput, sitePages } from '@/lib/share-pages'
import { artworkText, cleanSharing, emptyPair, hasMissingGlyphs, hasSharing, pageEdit, previewRequest, sharingSchema, type Sharing } from '@/lib/sharing'
import {
  commitEdit, editPage, ImageInUse, loadCatalog, MissingImage, publicDocuments, publicPages,
  seedCatalog, unregisterImage, updateVerification, usedImages,
} from '../catalog'
import { InvalidImage, normalizeImage, saveImage, uploadLimit } from '../images'
import { Conflict, diskStorage, LimitExceeded } from '../storage'

const post = seedDocuments().find(doc => doc.entry.status === 'published')!
const initial = seedCatalog([post])
const folders: string[] = []
async function openStore() {
  const folder = mkdtempSync(join(tmpdir(), 'studio-sharing-'))
  folders.push(folder)
  const store = diskStorage(folder)
  await store.write('catalog', initial, null)
  return store
}
afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true })
})

describe('search and social metadata', () => {
  it('represents both languages on every supported route with their existing defaults', () => {
    const pages = sitePages()
    expect(new Set(pages.map(page => page.path)).size).toBe(pages.length)
    expect(pages.some(page => page.group === 'projects')).toBe(true)
    expect(pages.some(page => page.group === 'services')).toBe(true)
    const { images } = sharingIndex([], publicDocuments(initial))
    expect(Object.keys(images)).toHaveLength((pages.length + 1) * 2)
    for (const page of pages) for (const locale of ['th', 'en'] as const) {
      const source = siteInput(page.path, locale)!
      expect(page[locale]).toEqual(source)
      const defaults = resolvedPage(source, locale, { title: ' ', description: '\n', alt: '' })
      expect(defaults).toMatchObject({
        title: source.title, description: source.description,
        socialTitle: source.title, socialDescription: source.description, card: source.image,
      })
      expect(images[localPath(locale, page.path)]).toEqual(source.image.url)
    }
    expect(hasSharing({ socialTitle: '  ' })).toBe(false)
    expect(cleanSharing({ title: '  Search  \n  title  ', description: '' })).toEqual({ title: 'Search title' })
  })

  it('keeps ownership and URL metadata while allowing a distinct social title and social fallback', () => {
    const google = 'public-google-value-in-a-test'
    const page = homeMetadata('th', { google, bing: '' }, {
      title: 'ค้นหา', description: 'รายละเอียด', socialTitle: 'ชื่อเมื่อแชร์', alt: 'คำอธิบายภาพ',
    })
    expect(page.verification?.google).toContain(google)
    expect(page.title).toEqual({ absolute: 'ค้นหา' })
    expect(page.alternates?.canonical).toBe('/th')
    for (const metadata of [page.openGraph, page.twitter]) {
      expect(metadata).toMatchObject({ title: 'ชื่อเมื่อแชร์', description: 'รายละเอียด', images: [
        { width: 1200, height: 630, alt: 'คำอธิบายภาพ', url: '/opengraph-image/th/home' },
      ] })
    }
  })

  it('keeps unsupported glyphs out of remote font requests without changing search or social text', () => {
    const title = 'เว็บไซต์ · Web studio 🚀'
    const image = { kind: 'design', art: 'lab', headline: title, caption: '' } as const
    expect(hasMissingGlyphs(image)).toBe(true)
    expect(artworkText(title)).toBe('เว็บไซต์ · Web studio …')
    expect(artworkText('เว็บแอป — ข้อมูล ปี ๒๕๖๙')).toBe('เว็บแอป — ข้อมูล ปี ๒๕๖๙')
    expect(resolvedPage(mainInput('/', 'th'), 'th', { title, image })).toMatchObject({ title, socialTitle: title })
  })

  it('versions what is drawn, independently per language and path, without exposing file IDs', () => {
    const image = { kind: 'design', art: 'lab', headline: '', caption: '' } as const
    const url = (copy: Sharing) => resolvedPage(mainInput('/', 'en'), 'en', copy).card.url
    const version = url({ image, title: 'A' })
    expect(version).toMatch(/^\/social-image\/en\/[a-f0-9]{20}\/home$/)
    expect(url({ image, title: 'A', description: 'new', alt: 'another alt' })).toBe(version)
    expect(url({ image, title: 'A', socialTitle: 'B' })).not.toBe(version)
    expect(url({ image: { ...image, headline: 'A' }, title: 'B' })).toBe(version)
    expect(url({ image: { ...image, caption: 'A' }, title: 'A' })).not.toBe(version)
    const uploaded = { kind: 'upload', id: randomUUID() } as const
    const path = url({ image: uploaded })
    expect(path).not.toContain(uploaded.id)
    expect(url({ image: uploaded, title: 'new title' })).toBe(path)
    const { images } = sharingIndex([{ path: '/', published: { en: { image: uploaded }, th: {} } }], [])
    expect(images['/']).toBe(path)
    expect(images['/th']).toBe(mainInput('/', 'th').image.url)
    expect(resolvedPage(mainInput('/about', 'en'), 'en', { image: uploaded }).card.url).not.toBe(path)
  })

  it('allows only local published routes, display fields and known image formats', () => {
    for (const path of ['/studio', '/th/about', '/journal/test', '//site', '/projects/../about', '/projects/no-such-item', '/about#bio']) {
      const parsed = pageEdit.safeParse({ action: 'savePage', path, value: emptyPair(), revision: null })
      expect(parsed.success && Boolean(siteInput(path, 'en'))).toBe(false)
    }
    for (const entry of [
      { title: 'x'.repeat(127) }, { description: '\0' }, { canonical: 'https://example.org' }, { robots: 'noindex' },
      { image: { kind: 'upload', id: '../owner.json' } }, { image: { url: 'https://example.org/photo.jpg' } },
    ]) expect(sharingSchema.safeParse(entry).success).toBe(false)
    expect(previewRequest.safeParse({ locale: 'th', image: { kind: 'upload', id: randomUUID() } }).success).toBe(false)
  })
})

describe('private drafts and image storage', () => {
  it('reads a pre-upgrade catalog, protects active edits, discards drafts and restores defaults', async () => {
    const store = await openStore()
    const verification = await updateVerification(store, { google: 'public-code-for-test-only', bing: '' }, null)
    const save = { action: 'savePage', path: '/', revision: null, value: { th: { title: '  ฉบับร่าง  ' }, en: {} } } as const
    const draft = await editPage(store, save)
    expect(draft.draft?.th.title).toBe('ฉบับร่าง')
    expect(publicPages((await loadCatalog(store)).value)).toEqual([{ path: '/', published: emptyPair() }])
    await expect(editPage(store, save)).rejects.toThrow(Conflict)
    const live = await editPage(store, { ...save, action: 'publishPage', revision: draft.revision })
    const changed = await editPage(store, { ...save, revision: live.revision, value: emptyPair() })
    const dropped = await editPage(store, { ...save, action: 'discardPage', revision: changed.revision })
    expect(dropped.draft).toBeUndefined()
    expect(dropped.published).toEqual(live.published)
    await editPage(store, { ...save, action: 'publishPage', revision: dropped.revision, value: emptyPair() })
    await expect(editPage(store, save)).rejects.toThrow(Conflict)
    const { value } = await loadCatalog(store)
    expect(value.verification).toEqual(verification)
    expect(value.articles).toEqual(initial.articles)
    expect(value.pages?.[0].published).toEqual(emptyPair())
  })

  it('rejects incorrect dimensions, broken PNGs, unsupported formats and excess bytes', async () => {
    const tiny = await sharp({ create: { width: 12, height: 9, channels: 3, background: 'white' } }).png().toBuffer()
    await expect(normalizeImage(tiny)).rejects.toThrow(InvalidImage)
    tiny.writeUInt32BE(1200, 16)
    tiny.writeUInt32BE(630, 20)
    await expect(normalizeImage(tiny)).rejects.toThrow(InvalidImage)
    await expect(normalizeImage(Buffer.from('<svg/>'))).rejects.toThrow(InvalidImage)
    await expect(normalizeImage(Buffer.alloc(uploadLimit + 1))).rejects.toThrow(LimitExceeded)
  })

  it('strips image metadata and keeps references in page drafts, article drafts, history and trash', async () => {
    const store = await openStore()
    const input = await sharp({ create: { width: 1200, height: 630, channels: 4, background: '#429fff80' } })
      .withMetadata().png().toBuffer()
    const { id } = await saveImage(store, input)
    const output = await store.images!.read(id)
    const info = await sharp(output!).metadata()
    expect(info).toMatchObject({ width: 1200, height: 630, format: 'png', hasAlpha: false })
    expect(info.exif).toBeUndefined()

    const sharing = { image: { kind: 'upload', id } } as const
    const save = { action: 'savePage', path: '/about', value: { en: sharing, th: {} }, revision: null } as const
    const draft = await editPage(store, save)
    await expect(unregisterImage(store, id)).rejects.toThrow(ImageInUse)
    await editPage(store, { ...save, action: 'discardPage', revision: draft.revision })
    const publish = { ...post, base: initial.articles[0].revision, id: randomUUID(), revision: null,
      entry: { ...post.entry, th: { ...post.entry.th, sharing } } }
    const saved = (await commitEdit(store, { ...publish, action: 'save' })).catalog
    expect(publicDocuments(saved)).toEqual([post])
    await expect(unregisterImage(store, id)).rejects.toThrow(ImageInUse)
    const live = (await commitEdit(store, { ...publish, action: 'publish', revision: saved.drafts[0].revision })).catalog
    const next = (await commitEdit(store, { ...publish, ...post, action: 'publish', base: live.articles[0].revision })).catalog
    expect(next.articles[0].entry.th.sharing).toBeUndefined()
    expect(usedImages(next)).toEqual(new Set([id]))
    const remove = { slug: post.slug, revision: next.articles[0].revision }
    const trash = (await commitEdit(store, { ...remove, action: 'trash' })).catalog
    await expect(unregisterImage(store, id)).rejects.toThrow(ImageInUse)
    await commitEdit(store, { ...remove, action: 'purge', revision: trash.articles[0].revision })
    await unregisterImage(store, id)
    await store.images!.remove(id)
    expect(await store.images!.read(id)).toBeNull()
    await expect(editPage(store, { ...save, revision: (await loadCatalog(store)).value.pages![0].revision }))
      .rejects.toThrow(MissingImage)
  })
})
