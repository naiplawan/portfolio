import { contentFor } from '@/lib/content'
import { linkedService, type Article } from '@/lib/journal/model'
import { localPath, type Locale } from '@/lib/i18n'

export type Service = ReturnType<typeof contentFor>['services']['offers'][number]

export const servicePath = (service: Service, locale: Locale) =>
  localPath(locale, '/services/' + service.slug)

export const serviceFor = (slug: string, locale: Locale) =>
  contentFor(locale).services.offers.find(offer => offer.slug === slug)

export const serviceParams = () => contentFor('en').services.offers.map(({ slug }) => ({ slug }))

export const serviceForProject = (slug: string, locale: Locale) =>
  contentFor(locale).services.offers.find(offer => offer.exampleHref === '/projects/' + slug)

export const servicesForArticle = (post: Article, locale: Locale) =>
  contentFor(locale).services.offers.filter(offer => linkedService(post, offer))
