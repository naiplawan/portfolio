'use client'

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export { MOTION_OK } from './media'

/** Frame-by-frame easing for the 8-bit look. */
export const stepped = (frames: number) => `steps(${frames})`

export { gsap, ScrollTrigger, useGSAP }
