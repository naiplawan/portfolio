import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { contactFormLimiter } from '@/lib/utils/rate-limit'
import { SOCIAL_LINKS } from '@/lib/constants'

const send = vi.fn()

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }))
vi.stubEnv('NEXT_PUBLIC_EMAILJS_SERVICE_ID', 'test-service')
vi.stubEnv('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID', 'test-template')
vi.stubEnv('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY', 'test-key')
const { default: ContactPage } = await import('@/app/_views/ContactPage')
afterAll(() => vi.unstubAllEnvs())

beforeEach(() => {
  send.mockReset().mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', send)
  contactFormLimiter.reset()
})
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

async function openForm() {
  render(<ContactPage />)
  const submit = screen.getByRole('button', { name: 'Send message' })
  await waitFor(() => expect(submit).toBeEnabled())
  return submit
}

function fillForm() {
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: "  Test O'Example " } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: "test.o'example@example.org" } })
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: '  See https://example.org/docs  ' } })
}

describe('contact form', () => {
  it('keeps contact details out of the URL before hydration and offers direct email', () => {
    const root = document.createElement('div')
    root.innerHTML = renderToStaticMarkup(<ContactPage />)
    expect(root.querySelector('form')).toHaveAttribute('method', 'post')
    for (const field of ['#name', '#email', '#message', 'button[type=submit]']) {
      expect(root.querySelector(field)).toBeDisabled()
    }
    expect(root.querySelector(`aside a[href="mailto:${SOCIAL_LINKS.email}"]`)).toBeTruthy()
  })

  it('preserves the exact reply address and links and resets the form on success', async () => {
    const submit = await openForm()
    fillForm()
    fireEvent.click(submit)
    expect(await screen.findByText(/Message sent/)).toBeInTheDocument()
    expect(send).toHaveBeenCalledTimes(1)
    const [url, options] = send.mock.calls[0]
    expect(url).toBe('https://api.emailjs.com/api/v1.0/email/send')
    expect(options).toMatchObject({ method: 'POST', headers: { 'Content-Type': 'application/json' } })
    expect(JSON.parse(options.body)).toEqual({
      service_id: 'test-service', template_id: 'test-template', user_id: 'test-key',
      template_params: {
        senderName: "Test O'Example", senderEmail: "test.o'example@example.org", message: 'See https://example.org/docs',
      },
    })
    expect(screen.getByLabelText('Message')).toHaveValue('')
    expect(contactFormLimiter.getStatus().attempts).toBe(1)
  })

  it.each(['offline', 'rejected'])('retains the draft when delivery is %s', async (mode) => {
    if (mode === 'offline') send.mockRejectedValueOnce(new Error('offline'))
    else send.mockResolvedValueOnce({ ok: false, status: 503 })
    const submit = await openForm()
    fillForm()
    fireEvent.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't be sent/)
    expect(submit).toBeEnabled()
    expect(screen.getByLabelText('Name')).toHaveValue("  Test O'Example ")
    expect(contactFormLimiter.getStatus().attempts).toBe(0)
  })

  it('limits subject prefill and checks message size even for programmatic changes', async () => {
    window.history.replaceState({}, '', '/contact?subject=' + 'a'.repeat(5050))
    const submit = await openForm()
    const message = screen.getByLabelText<HTMLTextAreaElement>('Message')
    expect(message.value.length).toBe(message.maxLength)
    fillForm()
    fireEvent.change(message, { target: { value: 'a'.repeat(message.maxLength + 1) } })
    fireEvent.submit(submit.closest('form')!)
    expect(screen.getByText(/at most 5000/)).toBeInTheDocument()
    expect(send).not.toHaveBeenCalled()
  })

  it('prevents invalid or automated submissions and respects the send limit', async () => {
    const submit = await openForm()
    fireEvent.click(submit)
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    fillForm()
    const trap = document.querySelector<HTMLInputElement>('input[name="bot-field"]')!
    fireEvent.change(trap, { target: { value: 'bot' } })
    fireEvent.click(submit)
    expect(send).not.toHaveBeenCalled()
    fireEvent.change(trap, { target: { value: '' } })
    for (let i = 0; i < 3; i++) contactFormLimiter.increment()
    fireEvent.click(submit)
    expect(screen.getByRole('alert')).toHaveTextContent(/Too many attempts/)
    expect(send).not.toHaveBeenCalled()
  })

  it('guides Thai speakers to the first invalid field and confirms delivery in Thai', async () => {
    window.history.replaceState({}, '', '/th/contact?subject=' + encodeURIComponent('ขอนัดคุย 30 นาที'))
    render(<ContactPage locale="th" />)
    const submit = screen.getByRole('button', { name: 'ส่งข้อความ' })
    const name = screen.getByLabelText('ชื่อ')
    const email = screen.getByLabelText('อีเมล')
    fireEvent.click(submit)
    expect(name).toHaveFocus()
    expect(name).toHaveAccessibleDescription('กรุณากรอกชื่อ')
    fireEvent.change(name, { target: { value: 'ทดสอบ' } })
    fireEvent.change(email, { target: { value: 'invalid' } })
    fireEvent.click(submit)
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription('กรุณากรอกอีเมลให้ถูกต้อง')
    fireEvent.change(email, { target: { value: 'test@example.org' } })
    fireEvent.click(submit)
    expect(await screen.findByText(/ส่งข้อความแล้ว/)).toBeInTheDocument()
    expect(JSON.parse(send.mock.calls[0][1].body).template_params.message).toBe('ขอนัดคุย 30 นาที')
  })
})
