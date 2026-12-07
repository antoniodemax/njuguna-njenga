import { describe, expect, it } from 'vitest'
import { coverCrop, SHOT_HEIGHT, SHOT_WIDTH } from '../admin/image'
import { snapshotProjects } from '../hooks/useProjects'
import { snapshotCertifications, snapshotSkills } from '../hooks/useSkills'
import { groupCertifications, parseSkillItems, type Certification } from './skills'
import { categoriesOf, featuredProjects, fromRow, isHttpsUrl, sortByPosition, type Project, type ProjectRow } from './projects'

const row: ProjectRow = {
  id: 'a',
  name: 'Alpha',
  category: 'AI assistant',
  status: 'Live demo',
  line: 'Does a thing.',
  image_url: '/shots/alpha.webp',
  live_url: 'https://alpha.example',
  repo_url: null,
  featured: true,
  position: 2,
}

const project = (changes: Partial<Project>): Project => ({ ...fromRow(row), ...changes })

describe('fromRow', () => {
  it('maps database columns to the names the pages use', () => {
    expect(fromRow({ ...row, repo_url: 'https://github.com/x/alpha' })).toEqual({
      id: 'a',
      name: 'Alpha',
      category: 'AI assistant',
      status: 'Live demo',
      line: 'Does a thing.',
      image: '/shots/alpha.webp',
      live: 'https://alpha.example',
      repo: 'https://github.com/x/alpha',
      featured: true,
      position: 2,
    })
  })

  it('leaves the code link out when there is none, so no empty button is drawn', () => {
    expect('repo' in fromRow(row)).toBe(false)
  })
})

describe('ordering and home page picks', () => {
  const list = [
    project({ id: 'c', name: 'Gamma', position: 3 }),
    project({ id: 'a', name: 'Alpha', position: 1, featured: false }),
    project({ id: 'z', name: 'Zeta', position: 2 }),
    project({ id: 'b', name: 'Beta', position: 2 }),
  ]

  it('sorts by position, then by name when positions tie', () => {
    expect(sortByPosition(list).map((p) => p.name)).toEqual(['Alpha', 'Beta', 'Zeta', 'Gamma'])
  })

  it('does not reorder the list it was given', () => {
    sortByPosition(list)
    expect(list[0].name).toBe('Gamma')
  })

  it('shows only switched-on projects on the home page, in the same order', () => {
    expect(featuredProjects(list).map((p) => p.name)).toEqual(['Beta', 'Zeta', 'Gamma'])
  })
})

describe('categoriesOf', () => {
  it('lists each kind once, in page order, with its count', () => {
    const list = [
      project({ id: '1', position: 1, category: 'Safety' }),
      project({ id: '2', position: 2, category: 'AI assistant' }),
      project({ id: '3', position: 3, category: 'Safety' }),
    ]
    expect(categoriesOf(list)).toEqual([
      { name: 'Safety', count: 2 },
      { name: 'AI assistant', count: 1 },
    ])
  })
})

describe('isHttpsUrl', () => {
  it('accepts https links only', () => {
    expect(isHttpsUrl('https://example.com/path')).toBe(true)
    expect(isHttpsUrl('http://example.com')).toBe(false)
    expect(isHttpsUrl('javascript:alert(1)')).toBe(false)
    expect(isHttpsUrl('example.com')).toBe(false)
    expect(isHttpsUrl('')).toBe(false)
  })
})

describe('screenshot crop', () => {
  const shape = SHOT_WIDTH / SHOT_HEIGHT

  it('keeps a 16:10 image whole', () => {
    expect(coverCrop(1920, 1200)).toEqual({ x: 0, y: 0, width: 1920, height: 1200 })
  })

  it('cuts a tall full-page capture from the top', () => {
    const crop = coverCrop(1280, 4000)
    expect(crop).toEqual({ x: 0, y: 0, width: 1280, height: 800 })
    expect(crop.width / crop.height).toBeCloseTo(shape)
  })

  it('cuts a too-wide image equally from both sides', () => {
    const crop = coverCrop(3000, 1000)
    expect(crop.width).toBe(1600)
    expect(crop.x).toBe(700)
    expect(crop.height).toBe(1000)
  })
})

// The screenshots that ship with the site, by file name.
const shippedShots = Object.keys(import.meta.glob('../../public/shots/*')).map((file) => file.split('/').pop())

describe('saved snapshot', () => {
  it('has projects, each with a unique id', () => {
    expect(snapshotProjects.length).toBeGreaterThan(0)
    expect(new Set(snapshotProjects.map((p) => p.id)).size).toBe(snapshotProjects.length)
  })

  it('points every local screenshot at a file that exists', () => {
    for (const p of snapshotProjects) {
      if (p.image.startsWith('/')) expect(shippedShots, p.image).toContain(p.image.replace('/shots/', ''))
      else expect(isHttpsUrl(p.image), p.image).toBe(true)
    }
  })
})

describe('skills and certifications', () => {
  const cert = (changes: Partial<Certification>): Certification => ({
    id: 'c',
    group_name: 'Cloud',
    name: 'Cert',
    issuer: null,
    year: null,
    in_progress: false,
    position: 1,
    ...changes,
  })

  it('puts certificates under their headings, each heading where its first one sits', () => {
    const groups = groupCertifications([
      cert({ id: '3', name: 'C', group_name: 'Cloud', position: 3 }),
      cert({ id: '2', name: 'B', group_name: 'Awards', position: 2 }),
      cert({ id: '1', name: 'A', group_name: 'Cloud', position: 1 }),
    ])
    expect(groups.map((g) => [g.name, g.items.map((c) => c.name)])).toEqual([
      ['Cloud', ['A', 'C']],
      ['Awards', ['B']],
    ])
  })

  it('reads typed skills one per line or by commas, dropping blanks and repeats', () => {
    expect(parseSkillItems(' React\n\nNext.js, react ,Tailwind CSS\n')).toEqual(['React', 'Next.js', 'Tailwind CSS'])
  })

  it('ships a snapshot of both lists', () => {
    expect(snapshotSkills.length).toBeGreaterThan(0)
    expect(snapshotSkills.every((group) => group.items.length > 0)).toBe(true)
    expect(snapshotCertifications.length).toBeGreaterThan(0)
  })
})
