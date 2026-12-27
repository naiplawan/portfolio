import RootDocument from '@/app/_views/RootDocument'
import { rootMetadata } from '@/lib/seo'

export const metadata = rootMetadata('th')

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="th">{children}</RootDocument>
}
