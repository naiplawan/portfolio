import { z } from 'zod'
import {
  siteSchema as profileSchema,
  aboutSchema,
  bookingSchema,
  homeSchema,
  projectSchema,
  servicesSchema,
  timelineSchema,
  SLUG_PATTERN,
} from '@/lib/content/schemas'

const text = z.string().trim().min(1).max(600)
const translation = z.object({
  home: homeSchema,
  about: aboutSchema,
  services: servicesSchema,
  booking: bookingSchema,
  faq: z
    .array(z.object({ question: text, answer: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(40),
})
export const settingsSchema = z.object({
  stats: z.boolean(),
  requests: z.boolean(),
  effects: z.boolean(),
  cursor: z.boolean(),
  secrets: z.boolean(),
  prices: z.array(z.object({ th: text, en: text, baht: z.int().min(0).max(100000000) })).max(30),
  slots: z.array(z.object({ time: z.iso.datetime(), minutes: z.int().min(10).max(240) })).max(180),
  showcases: z
    .array(
      z.object({ title: text, th: text, en: text, url: z.url({ protocol: /^https$/ }), photo: z.uuid().optional() }),
    )
    .max(40),
  testimonials: z.array(z.object({ name: text, th: text, en: text })).max(30),
})
export const initialSettings: Settings = {
  stats: false,
  requests: false,
  effects: true,
  cursor: true,
  secrets: true,
  prices: [],
  slots: [],
  showcases: [],
  testimonials: [],
}
export type Settings = z.infer<typeof settingsSchema>
export const contactSchema = profileSchema.pick({
  email: true,
  phone: true,
  location: true,
  linkedin: true,
  facebook: true,
})
export type Contact = z.infer<typeof contactSchema>
export const siteSchema = z.object({
  contact: contactSchema,
  th: translation,
  en: translation,
  timeline: timelineSchema,
  settings: settingsSchema,
  projects: z
    .array(projectSchema.safeExtend({ slug: z.string().regex(SLUG_PATTERN), photo: z.uuid().optional() }))
    .min(1),
})
export type Site = z.infer<typeof siteSchema>
export const siteRecord = z.object({
  revision: z.uuid(),
  published: siteSchema,
  draft: siteSchema.optional(),
  previous: siteSchema.optional(),
})
export const siteCommand = z.object({
  action: z.enum(['siteDraft', 'sitePublish']),
  revision: z.uuid().nullable(),
  site: siteSchema,
})
export const scheduleCommand = z.object({
  action: z.literal('schedule'),
  id: z.uuid(),
  revision: z.uuid(),
  at: z.iso.datetime().nullable(),
})
export const historyEntry = z.object({
  path: z.string(),
  date: z.iso.datetime(),
  th: z.int(),
  en: z.int(),
})
export const leadSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  message: z.string().trim().min(5).max(1600),
  slot: z.iso.datetime().nullable(),
  services: z.array(z.int().nonnegative()).max(30),
  consent: z.literal(true),
  website: z.literal(''),
})
export const stages = {
  new: 'มาใหม่',
  contacted: 'ติดต่อแล้ว',
  booked: 'ยืนยันนัด',
  won: 'รับงาน',
  closed: 'ปิดเรื่อง',
}
const stage = z.enum(['new', 'contacted', 'booked', 'won', 'closed'])
export const leadCommand = z.object({
  action: z.literal('lead'),
  id: z.uuid(),
  revision: z.uuid(),
  status: stage.or(z.literal('delete')),
  note: z.string().max(2000),
})
export const inboxSchema = z.array(
  leadSchema.omit({ consent: true, website: true, services: true }).extend({
    id: z.uuid(),
    revision: z.uuid(),
    created: z.iso.datetime(),
    status: stage,
    note: z.string(),
    items: z.array(z.string()),
    amount: z.number(),
    minutes: z.number(),
  }),
)
export type Lead = z.infer<typeof inboxSchema>[number]
export type ControlAction =
  | { action: 'discardSite'; revision: string }
  | z.infer<typeof siteCommand>
  | z.infer<typeof scheduleCommand>
  | z.infer<typeof leadCommand>
  | { action: 'site' | 'inbox' | 'metrics' | 'connectGoogle' | 'disconnectGoogle' | 'traffic' | 'snapshot' }
