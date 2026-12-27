'use client';

import Script from 'next/script';
import { Analytics as WebAnalytics, type BeforeSendEvent } from '@vercel/analytics/next';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { GA_TRACKING_ID } from './constants';
import { pageview } from './events';

declare global {
  interface Window {
    dataLayer?: IArguments[];
  }
}

function publicPage(event: BeforeSendEvent) {
  const url = new URL(event.url, window.location.origin)
  if (/^\/(studio|keystatic|api)(\/|$)/.test(url.pathname)) return null
  return { ...event, url: url.origin + url.pathname }
}

export function Analytics({ webAnalytics = false }: { webAnalytics?: boolean }) {
  const pathname = usePathname();
  const lastPage = useRef<string | null>(null);

  useEffect(() => {
    if (!GA_TRACKING_ID || lastPage.current === pathname) return;
    if (!window.gtag) {
      window.dataLayer ??= [];
      window.gtag = function () {
        window.dataLayer?.push(arguments);
      };
      window.gtag('js', new Date());
    }
    lastPage.current = pathname;
    pageview(pathname);
  }, [pathname]);

  return <>
    {webAnalytics && <WebAnalytics beforeSend={publicPage} />}
    {GA_TRACKING_ID && <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_TRACKING_ID)}`}
      strategy="afterInteractive"
    />}
  </>;
}

export default Analytics;
