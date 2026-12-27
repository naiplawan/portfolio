import { localPath, type LocalizedProps } from '@/lib/i18n'
import Link from 'next/link';
import { SpecimenScene } from '@/components/motion/SpecimenScene';

const links = [
  { label: 'Work', th: 'ผลงาน', href: '/projects' },
  { label: 'About', th: 'เกี่ยวกับผม', href: '/about' },
  { label: 'Contact', th: 'ติดต่อ', href: '/contact' },
];

export default function NotFound({ locale }: LocalizedProps) {
  const th = locale === 'th'
  return (
    <div className="container-premium section-padding">
      <p className="mb-6 flex items-baseline gap-4 border-t border-foreground pt-3">
        <span className="pixel-label">[404]</span>
        <span className="code-comment font-mono text-xs text-muted-foreground">{th ? 'ข้อผิดพลาด' : 'error'}</span>
      </p>

      <div className="grid gap-10 md:grid-cols-[1fr_minmax(0,24rem)] md:items-center">
        <div>
          <h1 className="font-display text-[clamp(3rem,10vw,7rem)] font-semibold leading-none tracking-tight">
            {th ? 'ไม่พบหน้าที่ค้นหา' : 'Specimen not found.'}
          </h1>
          <p className="mt-8 max-w-lg text-lg text-muted-foreground">
            {th ? 'ลองค้นดูทุกสไลด์แล้ว หน้านี้อาจถูกย้ายหรือไม่มีอยู่ในเว็บ' : 'This page doesn’t exist, or it migrated. We checked every slide.'}
          </p>
          <Link
            href={localPath(locale, '/')}
            className="mt-8 inline-flex h-11 items-center rounded-lg bg-foreground px-5 text-background transition-[opacity,transform] hover:opacity-85 motion-safe:active:translate-y-px"
          >
            <span className="pixel-label">▶ {th ? 'กลับหน้าแรก' : 'Press start to go home'}</span>
          </Link>
          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={localPath(locale, link.href)} className="ed-link">
                  {th ? link.th : link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <SpecimenScene th={th} className="pixelated w-full" />
      </div>
    </div>
  );
}
