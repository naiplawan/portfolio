import { PROFESSIONAL_INFO } from './constants'

/** Studio previews and server metadata must use the same title. */
export function pageTitle(title: string) {
  const branded = title + ' | ' + PROFESSIONAL_INFO.name
  return branded.length <= 60 ? branded : title
}
