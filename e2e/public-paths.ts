import { readdirSync, readFileSync } from 'node:fs'

const collection = (name: 'projects' | 'journal') =>
  readdirSync('content/' + name)
    .filter(file => file.endsWith('.json'))
    .filter(file => name !== 'journal' || JSON.parse(readFileSync('content/journal/' + file, 'utf8')).status === 'published')
    .map(file => '/' + name + '/' + file.slice(0, -5))
const services = JSON.parse(readFileSync('content/services.json', 'utf8')).offers as { slug: string }[]
const english = ['/', '/projects', ...collection('projects'), '/journal', ...collection('journal'),
  '/about', '/services', ...services.map(s => '/services/' + s.slug), '/booking', '/contact']
export const publicPaths = [...english, ...english.map(path => path === '/' ? '/th' : '/th' + path)]
