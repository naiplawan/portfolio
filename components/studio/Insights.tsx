import { ArrowUpRight } from 'lucide-react'

export function Insights({ site }: { site: string }) {
  return <>
    <section className="st-insights" aria-label="เครื่องมือวัดผล">
    {[
      ['Vercel Analytics', 'ดูจำนวนเข้าชมและเว็บต้นทาง กรองเส้นทาง /journal และ /th/journal', 'https://vercel.com/naiplawans/portfolio-page/analytics'],
      ['Google Search Console', 'ตรวจการทำดัชนี คำค้น และการแสดงผลจาก AI สำหรับเว็บไซต์ที่ยืนยันสิทธิ์แล้ว', 'https://search.google.com/search-console'],
      ['Bing Webmaster Tools', 'ดู AI Performance สำหรับ URL ที่ถูกอ้างอิงในบริการที่รองรับ เมื่อมีข้อมูลเพียงพอ', 'https://www.bing.com/webmasters/'],
    ].map(([name, body, link]) => <a key={name} href={link} target="_blank" rel="noreferrer">
      <b>{name} <ArrowUpRight size={16} /></b><p>{body}</p>
    </a>)}
    </section>
    <details className="st-setup">
      <summary>ตั้งค่าการค้นหาและส่งแผนผังเว็บไซต์</summary>
      <ol>
        <li>ใช้บัญชีเจ้าของเว็บไซต์เพิ่ม <a href={site} target="_blank" rel="noreferrer">{site}</a> ใน Search Console แบบ URL prefix และใน Bing Webmaster Tools</li>
        <li>หากยังไม่ได้ยืนยัน เลือกวิธี HTML tag นำเฉพาะค่า <code>content</code> ไปตั้งที่ <a href="https://vercel.com/naiplawans/portfolio-page/settings/environment-variables" target="_blank" rel="noreferrer">Vercel → Environment Variables</a> สำหรับ Production</li>
        <li>ใช้ <code>GOOGLE_VERIFICATION_CODE</code> หรือ <code>BING_VERIFICATION_CODE</code> ตามบริการ แล้ว Redeploy และกลับไปกดยืนยัน</li>
        <li>ส่ง <a href={site + '/sitemap.xml'} target="_blank" rel="noreferrer">{site}/sitemap.xml</a> ในหัวข้อ Sitemaps ของแต่ละบริการ</li>
      </ol>
      <p>เมื่อมีข้อมูล ลองเทียบหน้าที่มีคนอ่านกับหน้าในรายงาน <a href="https://support.google.com/webmasters/answer/16984139" target="_blank" rel="noreferrer">Generative AI ของ Google</a> และ <a href="https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/" target="_blank" rel="noreferrer">AI Performance ของ Bing</a> ทั้งสองบริการครอบคลุมเฉพาะระบบที่รายงานระบุ</p>
    </details>
  </>
}
