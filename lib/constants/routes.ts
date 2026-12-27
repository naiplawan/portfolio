/**
 * Application route constants
 * Centralized route definitions for type safety and consistency
 */
export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  SERVICES: '/services',
  PROJECTS: '/projects',
  CONTACT: '/contact',
  BOOKING: '/booking',
  JOURNAL: '/journal',
} as const;

export type Route = (typeof ROUTES)[keyof typeof ROUTES];
