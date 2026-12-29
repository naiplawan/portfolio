import ProjectsPage from '@/app/_views/ProjectsPage'
import { mainMetadata } from '@/lib/route-metadata'

export function generateMetadata() {
  return mainMetadata('/projects', 'th')
}

export default function Page() {
  return <ProjectsPage locale="th" />
}
