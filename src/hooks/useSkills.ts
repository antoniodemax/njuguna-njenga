import certificationRows from '../content/certifications.snapshot.json'
import skillRows from '../content/skills.snapshot.json'
import { createLiveList } from '../lib/liveList'
import { fetchCertifications, fetchSkillGroups, type Certification, type SkillGroup } from '../lib/skills'

export const snapshotSkills = skillRows as SkillGroup[]
export const snapshotCertifications = certificationRows as Certification[]

const skills = createLiveList('skills', snapshotSkills, fetchSkillGroups)
const certifications = createLiveList('certifications', snapshotCertifications, fetchCertifications)

/** Skill areas in the owner's order. Starts from the saved snapshot, then updates from the database. */
export const useSkills = skills.useList
export const refreshSkills = skills.refresh

/** Certificates and awards in the owner's order. */
export const useCertifications = certifications.useList
export const refreshCertifications = certifications.refresh
