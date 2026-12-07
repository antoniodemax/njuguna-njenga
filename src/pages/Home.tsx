import { About } from '../components/About'
import { ClientWork } from '../components/ClientWork'
import { GitHubProfiles } from '../components/GitHubProfiles'
import { Hero } from '../components/Hero'
import { InstallBar } from '../components/InstallBar'
import { Projects } from '../components/Projects'
import { SheetHeader } from '../components/SheetHeader'
import { SkillsAndCertifications } from '../components/SkillsLegend'
import { TitleBlock } from '../components/TitleBlock'

export function Home() {
  return (
    <>
      <SheetHeader />
      <main>
        <Hero />
        <About />
        <Projects />
        <ClientWork />
        <SkillsAndCertifications />
        <GitHubProfiles />
      </main>
      <TitleBlock />
      <InstallBar />
    </>
  )
}
