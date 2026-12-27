import { describe, expect, it } from 'vitest'
import { languageSwitch, navigationPath } from '@/lib/i18n'

describe('home navigation', () => {
  it('uses the same menu and language link for a regenerated home page as the browser', () => {
    expect(navigationPath('/index')).toBe(navigationPath('/'))
    expect(languageSwitch(navigationPath('/index')).href).toBe('/th')
    expect(languageSwitch(navigationPath('/th')).href).toBe('/')
  })

  it('preserves nested pages, including articles with the slug index', () => {
    expect(languageSwitch(navigationPath('/journal/index')).href).toBe('/th/journal/index')
    expect(languageSwitch(navigationPath('/th/projects/layer-3d')).href).toBe('/projects/layer-3d')
  })
})
