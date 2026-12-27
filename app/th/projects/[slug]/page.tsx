import ProjectPage from '@/app/_views/ProjectPage'
import { projectMetadata, projectParams } from '@/lib/route-metadata'

type Props = { params: Promise<{ slug: string }> }

export const generateStaticParams = projectParams

export async function generateMetadata({ params }: Props) {
  return projectMetadata((await params).slug, 'th')
}

export default async function Page({ params }: Props) {
  return <ProjectPage slug={(await params).slug} locale="th" />
}
