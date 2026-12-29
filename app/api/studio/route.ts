import { after, NextRequest } from 'next/server'
import { localPath } from '@/lib/i18n'
import { payload, reply, sessionCookie, trustedRequest } from '@/lib/studio/http'
import { siteInput, sharingIndex } from '@/lib/share-pages'
import { pageEdit, removeImage } from '@/lib/sharing'
import { notifyArticleChange, notifyPages } from '@/lib/indexnow'
import { refreshJournal, refreshPage, refreshVerification } from '@/lib/journal/live'
import { authenticate, authSchema, requireSession, sessionSeconds, Throttled, Unauthorized } from '@/lib/studio/auth'
import { commitEdit, editPage, editSchema, ImageInUse, loadCatalog, MissingImage, publicDocuments, publicPages, unregisterImage, updateVerification } from '@/lib/studio/catalog'
import { proofRequest } from '@/lib/studio/verification'
import { configuredStorage, Conflict, LimitExceeded } from '@/lib/studio/storage'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const store = configuredStorage()
    if (!store) return reply({ error: 'disabled' }, 404)
    const production = process.env.VERCEL_ENV === 'production'
    if (!trustedRequest(request.headers, production)) return reply({ error: 'origin' }, 403)
    const name = sessionCookie(production)
    const address = production ? request.headers.get('x-vercel-forwarded-for') || 'unknown' : 'sandbox'
    const session = request.cookies.get(name)?.value
    const body = await payload(request)
    if (!body || typeof body.action !== 'string') return reply({ error: 'invalid' }, 400)
    if (['activate', 'login', 'logout', 'changePassword'].includes(body.action)) {
      const input = authSchema.safeParse(body)
      if (!input.success) return reply({ error: 'invalid' }, 400)
      const token = await authenticate(store, input.data, address, session)
      const response = reply({ ok: true })
      response.cookies.set(name, token ?? '', {
        httpOnly: true, secure: production, sameSite: 'strict', path: '/', maxAge: token ? sessionSeconds : 0,
      })
      return response
    }

    if (body.action === 'session') {
      try { await requireSession(store, session) }
      catch (error) {
        if (error instanceof Unauthorized) return reply({ signedIn: false })
        throw error
      }
      return reply({ signedIn: true, catalog: (await loadCatalog(store)).value })
    }
    await requireSession(store, session)
    if (body.action === 'read') return reply((await loadCatalog(store)).value)
    if (body.action === 'pages') {
      const { value } = await loadCatalog(store)
      return reply(sharingIndex(publicPages(value), publicDocuments(value)))
    }
    if (body.action === 'removeImage') {
      const parsed = removeImage.safeParse(body)
      if (!parsed.success || !store.images) return reply({ error: 'invalid' }, 400)
      // Remove the reference under the catalogue's write lock before deleting the private file.
      await unregisterImage(store, parsed.data.id)
      await store.images.remove(parsed.data.id)
      return reply({ ok: true })
    }
    if (['savePage', 'publishPage', 'discardPage'].includes(body.action)) {
      const parsed = pageEdit.safeParse(body)
      if (!parsed.success || !siteInput(parsed.data.path, 'en') || !siteInput(parsed.data.path, 'th')) {
        return reply({ error: 'invalid' }, 400)
      }
      const record = await editPage(store, parsed.data)
      if (parsed.data.action === 'publishPage') {
        refreshPage(record.path)
        if (production) after(() => notifyPages([record.path, localPath('th', record.path)]))
      }
      return reply(record)
    }
    if (body.action === 'verifySite') {
      const proof = proofRequest.safeParse(body)
      if (!proof.success) return reply({ error: 'invalid' }, 400)
      const { current, revision, google, bing } = proof.data
      await authenticate(store, { action: 'confirm', current }, address, session)
      const updated = await updateVerification(store, { google, bing }, revision)
      refreshVerification()
      return reply(updated)
    }
    const parsed = editSchema.safeParse(body)
    if (!parsed.success) return reply({ error: 'invalid' }, 400)
    const edit = parsed.data
    const { catalog, publicChange } = await commitEdit(store, edit)
    if (edit.action === 'save') return reply(catalog.drafts[0])
    if (publicChange) {
      refreshJournal(publicChange)
      if (production) after(() => notifyArticleChange(publicChange))
    }
    return reply(catalog)
  } catch (error) {
    if (error instanceof Unauthorized) return reply({ error: 'unauthorized' }, 401)
    if (error instanceof Throttled) {
      const response = reply({ error: 'limited' }, 429)
      response.headers.set('Retry-After', '600')
      return response
    }
    if (error instanceof ImageInUse) return reply({ error: 'inUse' }, 409)
    if (error instanceof MissingImage) return reply({ error: 'missingImage' }, 422)
    if (error instanceof Conflict) return reply({ error: 'conflict' }, 409)
    if (error instanceof LimitExceeded) return reply({ error: 'size' }, 413)
    // Never send storage URLs, credential details, submitted text or stack traces to clients or logs.
    console.error('Journal request failed', error instanceof Error ? error.name : 'unknown')
    return reply({ error: 'unavailable' }, 503)
  }
}
