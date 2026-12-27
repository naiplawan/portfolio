import RootDocument from '@/app/_views/RootDocument'
import { rootMetadata } from '@/lib/seo'

export const metadata = rootMetadata('en')

export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="en">{children}</RootDocument>
}
