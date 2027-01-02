'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, Copy, Mail, Send } from 'lucide-react';
import { trackContactFormSubmit } from '@/components/analytics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SectionHeading } from '@/components/ui/section-heading';
import { Textarea } from '@/components/ui/textarea';
import { PHONE, PROFESSIONAL_INFO, SOCIAL_LINKS } from '@/lib/constants';
import type { Locale } from '@/lib/i18n';
import { contactFormLimiter, formatTimeRemaining } from '@/lib/utils/rate-limit';

const EMAILJS_SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID || '';
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY || '';
const EMAILJS_CONFIG_READY = Boolean(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

const MESSAGE_LIMIT = 5000;

type EmailProps = { recipient:string; locale: Locale; hydrated: boolean; subject: string; mailto: string };

// Only the query reader needs the client router. Contact details stay in the static HTML.
function ContactSubject({ onReady }: { onReady: (value: string) => void }) {
  const params = useSearchParams();
  const subject = params.get('subject')?.trim() ?? '';
  useEffect(() => { onReady(subject); }, [onReady, subject]);
  return null;
}

function DirectEmail({ locale, subject, hydrated, mailto, recipient }: EmailProps) {
  const th = locale === 'th';
  const [copied, setCopied] = useState<'idle' | 'success' | 'error'>('idle');
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(recipient);
      setCopied('success');
    } catch {
      setCopied('error');
    }
  };

  return (
    <section aria-labelledby="direct-email" className="min-w-0 border-y py-5">
      <h2 id="direct-email" className="section-label mb-3">{th ? 'อีเมล' : 'Email'}</h2>
      <a href={mailto} className="break-all font-display text-2xl font-semibold tracking-tight hover:text-accent sm:text-3xl">
        {recipient}
      </a>
      {subject && (
        <p className="mt-3 break-words text-muted-foreground">
          {th ? 'หัวข้ออีเมล' : 'Subject'} · <bdi>{subject}</bdi>
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
        <a className="primary-link" href={mailto}>
          <Mail size={17} aria-hidden /> {th ? 'เขียนอีเมล' : 'Write an email'}
        </a>
        {hydrated && (
          <button type="button" onClick={copyEmail} className="ed-link inline-flex min-h-11 items-center gap-2">
            <Copy size={16} aria-hidden /> {th ? 'คัดลอกอีเมล' : 'Copy email'}
          </button>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden mt-3">
        {copied === 'success' && (th ? 'คัดลอกอีเมลแล้ว' : 'Email address copied.')}
        {copied === 'error' && (th ? 'คัดลอกอัตโนมัติไม่ได้ เลือกที่อยู่อีเมลด้านบนเพื่อคัดลอกเองได้ครับ' : 'Select and copy the address above. Clipboard access is unavailable.')}
      </p>
    </section>
  );
}

function ContactForm({ locale, subject, hydrated, mailto, recipient }: EmailProps) {
  const th = locale === 'th';
  const [senderEmail, setSenderEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [draft, setMessage] = useState<string | null>(null);
  const message = draft ?? (subject ? subject.slice(0, MESSAGE_LIMIT - 2) + '\n\n' : '');
  const [honeypot, setHoneypot] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errors, setErrors] = useState<{ email?: string; message?: string; name?: string }>({});
  const disabled = !hydrated || isLoading;

  const validateForm = () => {
    const newErrors: { email?: string; message?: string; name?: string } = {};

    if (!senderName.trim()) {
      newErrors.name = th ? 'กรุณากรอกชื่อ' : 'Please enter your name';
    } else if (senderName.trim().length < 2) {
      newErrors.name = th ? 'ชื่อต้องมีอย่างน้อย 2 ตัวอักษร' : 'Name must be at least 2 characters';
    }

    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!senderEmail.trim()) {
      newErrors.email = th ? 'กรุณากรอกอีเมล' : 'Please enter your email';
    } else if (!emailRegex.test(senderEmail.trim())) {
      newErrors.email = th ? 'กรุณากรอกอีเมลให้ถูกต้อง' : 'Please enter a valid email address';
    }

    if (!message.trim()) {
      newErrors.message = th ? 'กรุณากรอกข้อความ' : 'Please enter a message';
    } else if (message.length > MESSAGE_LIMIT) {
      newErrors.message = th ? `ข้อความยาวได้ไม่เกิน ${MESSAGE_LIMIT} ตัวอักษร` : `Message must be at most ${MESSAGE_LIMIT} characters`;
    } else if (message.trim().length < 10) {
      newErrors.message = th ? 'ข้อความต้องมีอย่างน้อย 10 ตัวอักษร' : 'Message must be at least 10 characters';
    }

    setErrors(newErrors);
    const first = newErrors.name ? 'name' : newErrors.email ? 'email' : newErrors.message ? 'message' : null;
    if (first) document.getElementById(first)?.focus();
    return !first;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (disabled || honeypot) return;
    setStatus('idle');

    const rateLimitCheck = contactFormLimiter.check();
    if (!rateLimitCheck.allowed) {
      setErrors({
        email: th ? `ส่งข้อความครบจำนวนแล้ว ลองใหม่ในอีก ${Math.ceil(rateLimitCheck.resetIn / 60000)} นาที` : `Too many attempts. Please try again in ${formatTimeRemaining(rateLimitCheck.resetIn)}.`,
      });
      return;
    }

    if (!validateForm()) return;

    setIsLoading(true);
    try {
      // The REST endpoint works even when the browser denies access to localStorage.
      // Double-brace EmailJS variables escape the template values at render time.
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout?.(15000),
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            senderName: senderName.trim(),
            senderEmail: senderEmail.trim(),
            message: message.trim(),
          },
        }),
      });
      if (!response.ok) throw new Error('Email delivery failed');
    } catch {
      setStatus('error');
      trackContactFormSubmit(false);
      return;
    } finally {
      setIsLoading(false);
    }

    contactFormLimiter.increment();
    setStatus('success');
    setSenderEmail('');
    setSenderName('');
    setMessage('');
    setErrors({});
    trackContactFormSubmit(true);
  };

  return (
    <div>
      {status === 'success' && (
        <p role="status" className="mb-8 flex items-center gap-2 border-l-2 border-success pl-4 text-sm text-success">
          <CheckCircle className="h-4 w-4" />
          {th ? 'ส่งข้อความแล้ว ขอบคุณที่ติดต่อมาครับ' : 'Message sent. Thank you for reaching out.'}
        </p>
      )}

      {status === 'error' && (
        <p role="alert" className="mb-8 border-l-2 border-accent pl-4 text-sm leading-relaxed">
          {th ? 'ส่งข้อความไม่ได้ ลองอีกครั้งหรือส่งอีเมลไปที่ ' : "The message couldn't be sent. Please try again or email "}
          <a className="ed-link break-all" href={mailto}>{recipient}</a>
        </p>
      )}
      <noscript>
        <p className="mb-8">
          {th ? 'เปิด JavaScript เพื่อส่งข้อความ หรือส่งอีเมลมาที่ ' : 'Sending this form requires JavaScript. Email '}
          <a className="ed-link" href={mailto}>{recipient}</a>{th ? '' : ' directly.'}
        </p>
      </noscript>
      <form method="post" noValidate onSubmit={handleSubmit} className="space-y-8">
        <input
          type="text"
          name="bot-field"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          style={{ display: 'none' }}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />

        <div className="grid gap-8 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="name" className="section-label">{th ? 'ชื่อ' : 'Name'}</label>
            <Input
              id="name"
              name="senderName"
              type="text"
              autoComplete="name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              maxLength={100}
              placeholder={th ? 'ชื่อของคุณ' : 'Your name'}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'name-error' : undefined}
              className={`h-12 text-base ${errors.name ? 'border-destructive' : ''}`}
              disabled={disabled}
            />
            {errors.name && <p id="name-error" className="text-sm text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="email" className="section-label">{th ? 'อีเมล' : 'Email'}</label>
            <Input
              id="email"
              name="senderEmail"
              type="email"
              autoComplete="email"
              value={senderEmail}
              onChange={(e) => setSenderEmail(e.target.value)}
              maxLength={500}
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={`h-12 text-base ${errors.email ? 'border-destructive' : ''}`}
              disabled={disabled}
            />
            {errors.email && <p id="email-error" role="alert" className="text-sm text-destructive">{errors.email}</p>}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="message" className="section-label">{th ? 'ข้อความ' : 'Message'}</label>
            <span className="mono-tag">{message.length}/{MESSAGE_LIMIT}</span>
          </div>
          <Textarea
            id="message"
            name="message"
            placeholder={th ? 'เล่าเกี่ยวกับงานที่คุณต้องการ…' : 'Tell me about your project…'}
            maxLength={MESSAGE_LIMIT}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'message-error' : undefined}
            className={`min-h-[180px] resize-y text-base ${errors.message ? 'border-destructive' : ''}`}
            disabled={disabled}
          />
          {errors.message && <p id="message-error" className="text-sm text-destructive">{errors.message}</p>}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={disabled}
          className="w-full sm:w-auto"
        >
          {isLoading ? (
            <>
              <span className="mr-2 h-4 w-4 motion-safe:animate-spin rounded-full border-2 border-current border-t-transparent" />
              {th ? 'กำลังส่ง…' : 'Sending…'}
            </>
          ) : (
            <>
              {th ? 'ส่งข้อความ' : 'Send message'}
              <Send className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  );
}

export default function ContactPage({ locale = 'en', contact }: { locale?: Locale; contact?: import('@/lib/studio/control').Contact }) {
  const recipient = contact?.email ?? SOCIAL_LINKS.email
  const th = locale === 'th';
  const [input, setInput] = useState<string | null>(null);
  const hydrated = input !== null;
  // Only the first line belongs in a mail header. Keep the draft out of the URL.
  const subject = Array.from((input ?? '').split(/[\r\n]/, 1)[0]).slice(0, 180).join('');
  const mailto = 'mailto:' + recipient + (subject ? '?subject=' + encodeURIComponent(subject) : '');
  const translated = { Email: 'อีเมล', Phone: 'โทรศัพท์', LINE: 'LINE', Location: 'ที่ตั้ง' };
  const channels = [
    ...(EMAILJS_CONFIG_READY ? [{ label: 'Email' as const, value: recipient, href: mailto }] : []),
    { label: 'Phone', value: contact?.phone ?? PHONE.label, href: contact ? 'tel:' + contact.phone.replaceAll(' ','') : PHONE.href },
    ...(SOCIAL_LINKS.line ? [{ label: 'LINE' as const, value: th ? 'เพิ่มเพื่อน' : 'Add friend', href: SOCIAL_LINKS.line }] : []),
    { label: 'Location', value: contact?.location ?? PROFESSIONAL_INFO.location, href: undefined },
  ] as const;

  return (
    <div className="container-premium section-padding">
      <Suspense fallback={null}><ContactSubject onReady={setInput} /></Suspense>
      <SectionHeading as="h1" label={th ? 'ติดต่อ' : 'Contact'} title={th ? 'เล่าโปรเจกต์ของคุณให้ผมฟัง' : "Tell me what you're building"}>
        {th ? 'คุณกำลังทำอะไรให้ใครใช้ ติดปัญหาตรงไหน และอยากให้งานเสร็จเมื่อไร ปกติผมตอบภายใน 24 ชั่วโมงครับ' : 'Who it’s for, where you’re stuck, and when you need it. I usually reply within 24 hours.'}
      </SectionHeading>

      <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr] lg:gap-20">
        {EMAILJS_CONFIG_READY
          ? <ContactForm locale={locale} hydrated={hydrated} subject={input ?? ''} mailto={mailto} recipient={recipient} />
          : <DirectEmail locale={locale} hydrated={hydrated} subject={subject} mailto={mailto} recipient={recipient} />}
        <aside>
          <dl className="border-t border-[hsl(var(--rule))]">
            {channels.map(({ label, value, href }) => (
              <div key={label} className="border-b border-[hsl(var(--rule))] py-5">
                <dt className="section-label mb-1">{th ? translated[label] : label}</dt>
                <dd className="text-lg">
                  {href ? (
                    <a href={href} className="ed-link break-all">{value}</a>
                  ) : (
                    th && value === 'Bangkok, Thailand' ? 'กรุงเทพฯ ประเทศไทย' : value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm text-muted-foreground">
            {th ? 'เปิดรับทั้งงานฟรีแลนซ์และงานประจำ' : 'Open to freelance projects and full-time opportunities.'}
          </p>
        </aside>
      </div>
    </div>
  );
}
