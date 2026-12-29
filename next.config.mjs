import { env } from 'node:process'

// The public site's response must identify the build that actually reached the domain.
const revision = env.VERCEL_GIT_COMMIT_SHA
const analyticsEnabled = Boolean(env.NEXT_PUBLIC_GA_MEASUREMENT_ID || env.NEXT_PUBLIC_GA_ID)
const tagManager = analyticsEnabled ? ' https://www.googletagmanager.com' : ''
const analytics = analyticsEnabled ? ' https://*.google-analytics.com https://*.analytics.google.com' : ''
const devEval = env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''

/** Site-wide CSP; the Keystatic admin also shows GitHub avatars. */
const contentSecurityPolicy = (extraImgSrc = '') =>
  [
    "default-src 'self'",
    // Static App Router pages emit inline bootstrap scripts. Only dev needs eval.
    `script-src 'self' 'unsafe-inline'${devEval} https://vercel.live${tagManager}`,
    // unsafe-inline for styles is required by Tailwind CSS and some UI libraries
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    // Removed http: - only allow HTTPS images
    `img-src 'self' data: blob: https://opengraph.githubassets.com https://github.com${extraImgSrc}${tagManager}${analytics}`,
    "font-src 'self' data: https://fonts.gstatic.com",
    `connect-src 'self' https://api.github.com https://*.vercel-insights.com https://vercel.live https://api.emailjs.com${tagManager}${analytics}`,
    "frame-src 'self' https://vercel.live",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://api.emailjs.com",
    "frame-ancestors 'none'",
  ].join('; ')

// WebKit upgrades even a loopback preview's CSS and scripts to HTTPS when
// upgrade-insecure-requests is present. Keep it for every non-local host.
function cspHeaders(source, extraImgSrc = '') {
  const key = 'Content-Security-Policy'
  const policy = contentSecurityPolicy(extraImgSrc)
  return [
    { source, headers: [{ key, value: policy + '; upgrade-insecure-requests' }] },
    {
      source,
      has: [{ type: 'header', key: 'host', value: String.raw`(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?` }],
      headers: [{ key, value: policy }],
    },
  ]
}

const cardAssets = ['./app/opengraph-image/fonts/*.woff', './app/opengraph-image/lab.png']
const studioAssets = [...cardAssets, './public/assets/lab/dna.webp', './public/assets/lab/terminal.webp']

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Keystatic's GitHub mode signs in through 127.0.0.1 under `next dev`
  allowedDevOrigins: ['127.0.0.1'],

  // Curated projects are read from content/projects/ at render time (ISR on /projects)
  outputFileTracingIncludes: {
    '/**': ['./content/**/*'],
    // Studio can publish a new article after the static build.
    '/journal-card/**': cardAssets,
    '/social-image/**': studioAssets,
    '/api/studio/images': studioAssets,
  },

  // Image optimization
  images: {
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'opengraph.githubassets.com',
      },
      {
        protocol: 'https',
        hostname: 'github.com',
      },
      {
        protocol: 'https',
        hostname: 'user-images.githubusercontent.com',
      },
    ],
  },

  // Performance optimizations
  compress: true,
  poweredByHeader: false,

  // Experimental features for performance
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  async rewrites() {
    return [{ source: '/vinly-fold/privacy', destination: '/vinly-fold/privacy/index.html' }]
  },

  async redirects() {
    return [
      // Keep previously rendered language links on the canonical home pages.
      ['/index', '/'],
      ['/th/index', '/th'],
      ['/blog', '/journal'],
      ['/blog/:slug', '/journal/:slug'],
      ['/th/blog', '/th/journal'],
      ['/th/blog/:slug', '/th/journal/:slug'],
      ['/rss.xml', '/journal/feed.xml'],
      ['/th/rss.xml', '/th/journal/feed.xml'],
      ['/assets/projects/perd-wai.png', '/assets/projects/perd-wai/image.png'],
      ['/assets/projects/layer-3d.png', '/assets/projects/layer-3d/image.png'],
      ['/assets/projects/cafe-nme.webp', '/assets/projects/cafe-nme/image.webp'],
      ['/assets/byte-track.png', '/assets/projects/bytetrack/image.png'],
    ].map(([source, destination]) => ({ source, destination, permanent: true }))
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          ...(revision && /^[0-9a-f]{40}$/.test(revision)
            ? [{ key: 'X-Portfolio-Revision', value: revision }]
            : []),
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
      // Vercel serves the root manifest as a static .json file.
      {
        source: '/manifest.json',
        headers: [
          { key: 'Content-Type', value: 'application/manifest+json; charset=utf-8' },
          { key: 'Content-Language', value: 'en-US' },
        ],
      },
      ...cspHeaders('/(.*)'),
      ...cspHeaders('/keystatic/:path*', ' https://avatars.githubusercontent.com'),
    ];
  },
};

export default nextConfig;
