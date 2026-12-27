import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { SOCIAL_LINKS } from '@/lib/constants'

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }))
vi.stubEnv('NEXT_PUBLIC_EMAILJS_SERVICE_ID', '')
const { default: ContactPage } = await import('@/app/_views/ContactPage')
afterAll(() => vi.unstubAllEnvs())
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('contact without a delivery service', () => {
  it('renders direct email and phone links before hydration without a dead form', () => {
    const root = document.createElement('div')
    root.innerHTML = renderToStaticMarkup(<ContactPage />)
    expect(root.querySelector('form,button')).toBeNull()
    expect(root.querySelector('a.primary-link')).toHaveAttribute('href', 'mailto:' + SOCIAL_LINKS.email)
    expect(root.querySelector('a[href^="tel:"]')).toBeTruthy()
  })

  it('keeps a localized subject in one mail header and copies only the address', async () => {
    const subject = 'ขอนัดคุย 30 นาที & ถามราคา'
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    window.history.replaceState({}, '', '/th/contact?subject=' + encodeURIComponent(subject + '\nSecond line'))
    render(<ContactPage locale="th" />)
    const action = screen.getByRole('link', { name: 'เขียนอีเมล' })
    expect(action).toHaveAttribute('href', 'mailto:' + SOCIAL_LINKS.email + '?subject=' + encodeURIComponent(subject))
    fireEvent.click(screen.getByRole('button', { name: 'คัดลอกอีเมล' }))
    expect(await screen.findByText('คัดลอกอีเมลแล้ว')).toBeInTheDocument()
    expect(writeText).toHaveBeenCalledWith(SOCIAL_LINKS.email)
  })

  it('retains a selectable address if clipboard permission is denied', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('denied')) } })
    render(<ContactPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy email' }))
    expect(await screen.findByText(/Select and copy/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: SOCIAL_LINKS.email })).toHaveAttribute('href', 'mailto:' + SOCIAL_LINKS.email)
  })
})
