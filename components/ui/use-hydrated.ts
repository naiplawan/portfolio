import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}
const client = () => true
const server = () => false

/** Render usable server markup until React can handle interaction. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, client, server)
}
