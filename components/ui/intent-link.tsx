'use client'

import Link from 'next/link'
import { useState, type ComponentProps } from 'react'

type Props = Omit<ComponentProps<typeof Link>, 'prefetch' | 'onMouseEnter' | 'onFocus' | 'onTouchStart'>

/** Avoid fetching an entire menu or project archive when its links enter the viewport. */
export function IntentLink(props: Props) {
  const [intent, setIntent] = useState(false)
  const prepare = () => setIntent(true)
  return <Link {...props} prefetch={intent ? null : false}
    onMouseEnter={prepare} onFocus={prepare} onTouchStart={prepare} />
}
