import { createContext, useContext } from 'react'
import { linkedService } from '@/lib/journal/model'
import type { Draft } from '@/lib/studio/drafts'
import type { Service } from '@/lib/content/services'

export type ServiceChoice = Pick<Service, 'slug' | 'title' | 'guides'>
export const ServiceOptions = createContext<ServiceChoice[]>([])

export function useServices(item: Draft) {
  const choices = useContext(ServiceOptions)
  const selected = choices.filter(service =>
    linkedService({ slug: item.slug, serviceSlugs: item.entry.serviceSlugs }, service))
  return { choices, selected }
}
