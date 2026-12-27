'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { GA_TRACKING_ID } from './constants';
import { pageview } from './events';

declare global {
  interface Window {
    dataLayer?: IArguments[];
  }
}

export function Analytics() {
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

  if (!GA_TRACKING_ID) return null;

  return (
    <Script
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_TRACKING_ID)}`}
      strategy="afterInteractive"
    />
  );
}

export default Analytics;
