import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { PRODUCTION_URL } from '../lib/constants'
import { seedDocuments } from '../lib/content/journal'
import { seedCatalog, loadCatalog } from '../lib/studio/catalog'
import { newOwner } from '../lib/studio/auth'
import { diskStorage, privateStorage } from '../lib/studio/storage'

async function main() {
  const local = process.argv.includes('--local')
  const production = process.argv.includes('--production')
  if (local === production || (production && !process.env.BLOB_READ_WRITE_TOKEN)) {
    throw new Error('Specify --local or --production with the production Blob credential')
  }
  const dir = resolve('.studio-local')
  const store = local ? diskStorage(dir) : privateStorage(process.env.BLOB_READ_WRITE_TOKEN!)
  const site = local ? 'http://127.0.0.1:3377' : PRODUCTION_URL
  const output = local ? dir : join(homedir(), 'Downloads', 'Journal-Studio-Access')
  const existing = await store.read('catalog')
  if (!existing) await store.write('catalog', seedCatalog(seedDocuments()), null)
  const catalog = (await loadCatalog(store)).value
  console.log('Journal connected. Articles:', catalog.articles.length)
  const account = await store.read('owner')
  if (account && !process.argv.includes('--reset-access')) {
    console.log('Keeping existing access. Open ' + site + '/studio')
    return
  }
  const { owner, code } = newOwner()
  await mkdir(output, { mode: 0o700, recursive: true })
  const file = join(output, account ? 'Activate-' + Date.now() + '.html' : 'Activate.html')
  // The secret lives only on the owner's machine and is sent to the server once, by POST.
  const html = `<!doctype html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>เปิดใช้งาน Journal Studio</title>
<style>
body{margin:10vh auto;max-width:36rem;padding:1.5rem;background:#faf9f6;color:#201e1b;font:17px/1.75 system-ui,sans-serif}
h1{font-size:clamp(1.9rem,6vw,2.6rem);line-height:1.35}b,small{color:#196731}summary{cursor:pointer}
code{overflow-wrap:anywhere;user-select:all}a{display:inline-block;padding:.8rem 1.35rem;background:#176e36;color:white;text-decoration:none;border-radius:5px}
hr{border:0;border-top:1px solid #d9d5ce;margin:2rem 0}a:focus-visible{outline:3px solid #201e1b;outline-offset:4px}
</style></head>
<body><main><b>~/ Journal Studio · ${local ? 'เครื่องทดสอบ' : 'สำหรับเจ้าของเว็บไซต์'}</b>
<h1>ตั้งรหัสผ่านครั้งแรก</h1>
<p>เปิด Studio ที่ ${site} แล้วตั้งรหัสผ่านส่วนตัวอย่างน้อย 15 ตัวอักษร ให้เบราว์เซอร์ช่วยจำได้</p>
<a href="${site}/studio#activate=${code}" rel="noreferrer">เปิดใช้งาน Studio ↗</a>
<hr><p>ลิงก์นี้ใช้ได้ครั้งเดียว เก็บไฟล์นี้ไว้เป็นส่วนตัวจนตั้งรหัสผ่านสำเร็จแล้วลบไฟล์ได้เลย ครั้งต่อไปเปิด ${site}/studio และใช้รหัสผ่านที่ตั้งไว้</p>
<details><summary>รหัสเปิดใช้งานสำหรับกรอกด้วยตัวเอง</summary><p>เปิด Studio เลือก “ตั้งรหัสผ่านครั้งแรก” แล้วใส่รหัสนี้</p><code>${code}</code></details>
</main></body></html>`
  await writeFile(file, html, { mode: 0o600, flag: 'wx' })
  await store.write('owner', owner, account?.etag ?? null)
  console.log('Open the private one-time setup file:', file)
}

main().catch(error => {
  console.error('Could not provision Studio:', error instanceof Error ? error.name : 'unknown error')
  process.exitCode = 1
})
