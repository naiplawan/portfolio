import { PROFESSIONAL_INFO } from './constants'

/** Studio previews and server metadata must use the same title. */
export function pageTitle(title: string) {
  return title.length > 58 ? title : title + ' | ' + PROFESSIONAL_INFO.name
}
