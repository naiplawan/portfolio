import { expect, test } from 'vitest'
import { competingPages } from '../competing'

const row = (query: string, page: string) => ({
  keys: [query, page], clicks: 1, impressions: 2, ctr: 0.5, position: 3,
})

test('only distinct URLs for the same query compete, in report order', () => {
  const rows = [
    row('เว็บไซต์', '/th'), row('solo', '/'), row('test', '/a'), row('solo', '/'),
    row('เว็บไซต์', '/th/about'), row('test', '/b'), row('test', '/a'),
  ]
  expect(competingPages(rows)).toEqual([rows[0], rows[2], rows[4], rows[5], rows[6]])
  expect(competingPages(rows.slice(0, 4))).toEqual([])
  expect(competingPages([])).toEqual([])
})

test('reads keys at most twice per row for a full report of unique queries', () => {
  let reads = 0
  const rows = Array.from({ length: 1000 }, (_, i) => ({
    ...row('', ''),
    get keys() {
      reads++
      return ['q' + i, 'p' + i]
    },
  }))
  expect(competingPages(rows)).toEqual([])
  expect(reads).toBeLessThanOrEqual(2000)
})
