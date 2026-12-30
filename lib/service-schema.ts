import { SITE_URL } from '@/lib/constants'
import { contentFor } from '@/lib/content'
import { servicePath, type Service } from '@/lib/content/services'
import { localPath, type Locale } from '@/lib/i18n'
import { SCHEMA_IDS } from '@/lib/seo'

function serviceNode(offer: Service, locale: Locale) {
  const url = SITE_URL + servicePath(offer, locale)
  return {
    '@type': 'Service', '@id': url + '#service', url,
    name: offer.heading, serviceType: offer.title, description: offer.summary,
    provider: { '@id': SCHEMA_IDS.person },
    audience: { '@type': 'Audience', audienceType: offer.suitableFor },
    serviceOutput: { '@type': 'Thing', name: offer.title, description: offer.deliverable },
  }
}

export function serviceCatalog(locale: Locale, offers = contentFor(locale).services.offers) {
  const url = SITE_URL + localPath(locale, '/services')
  const name = locale === 'th' ? 'บริการพัฒนาเว็บ' : 'Web development services'
  return {
    '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': url + '#page',
    url, name, inLanguage: locale, isPartOf: { '@id': SCHEMA_IDS.website },
    mainEntity: {
      '@type': 'OfferCatalog', '@id': url + '#catalog', name,
      itemListElement: offers.map(offer => ({
        '@type': 'Offer', url: SITE_URL + servicePath(offer, locale),
        offeredBy: { '@id': SCHEMA_IDS.person }, itemOffered: serviceNode(offer, locale),
      })),
    },
  }
}

export function serviceGraph(offer: Service, locale: Locale) {
  const service = serviceNode(offer, locale)
  return {
    '@context': 'https://schema.org', '@type': 'WebPage', '@id': service.url + '#page',
    url: service.url, name: service.name, description: service.description, inLanguage: locale,
    mainEntity: service, isPartOf: { '@id': SITE_URL + localPath(locale, '/services') + '#page' },
    author: { '@id': SCHEMA_IDS.person },
    mentions: offer.questions.map(({ question, answer }, index) => ({
      '@type': 'Question', name: question, url: service.url + '#question-' + (index + 1),
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }
}
