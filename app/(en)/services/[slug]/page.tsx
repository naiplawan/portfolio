import ServicePage from '@/app/_views/ServicePage'
import { serviceParams } from '@/lib/content/services'
import { serviceMetadata } from '@/lib/route-metadata'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = serviceParams

export async function generateMetadata({ params }: Props) {
  return serviceMetadata((await params).slug, 'en')
}

export default async function Page({ params }: Props) {
  return <ServicePage slug={(await params).slug} locale="en" />
}
