import ProjectsPage from '@/app/_views/ProjectsPage'
import { pageSeo } from '@/lib/seo'

export const metadata = pageSeo('/projects', 'en')

export default function Page() {
  return <ProjectsPage locale="en" />
}
