export function bangkok(iso: string) {
  return iso ? new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(0, 16) : ''
}
export function utc(value: string) {
  return value ? new Date(value + ':00+07:00').toISOString() : ''
}
