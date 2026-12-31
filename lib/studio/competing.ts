import type { SearchRow } from './metrics'

/** Keep the original report order and include the first page of each matching query. */
export function competingPages(rows: SearchRow[]) {
  const firstPage = new Map<string, string>()
  const multiple = new Set<string>()
  for (const { keys: [query, page] } of rows) {
    if (!firstPage.has(query)) firstPage.set(query, page)
    else if (firstPage.get(query) !== page) multiple.add(query)
  }
  return rows.filter(row => multiple.has(row.keys[0]))
}
