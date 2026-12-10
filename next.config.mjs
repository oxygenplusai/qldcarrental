const isDevelopment = process.env.NODE_ENV !== "production"

function createContentSecurityPolicy() {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com https://*.google-analytics.com https://googleads.g.doubleclick.net https://*.g.doubleclick.net https://www.google.com https://connect.facebook.net https://code.tidio.co${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https: https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.au https://www.facebook.com",
    "font-src 'self' data: https:",
    "connect-src 'self' https: ws: wss: https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.facebook.com",
    "media-src 'self' data: blob: https:",
    "frame-src 'self' https://www.google.com https://maps.google.com https://www.googletagmanager.com https://td.doubleclick.net",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]

  if (!isDevelopment) {
    directives.push("upgrade-insecure-requests")
  }

  return directives.join("; ")
}

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: createContentSecurityPolicy(),
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
]

const CANONICAL_HOSTNAME = "qldcarhire.com.au"
const WWW_HOSTNAME = "www.qldcarhire.com.au"

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: false,
  experimental: {
    agentUpgrade: "security",
    // Shared build hosts can report many CPUs while enforcing a much lower
    // process/thread limit. Keep page-data generation within that limit.
    cpus: 2,
  },
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: WWW_HOSTNAME,
          },
        ],
        destination: `https://${CANONICAL_HOSTNAME}/:path*`,
        statusCode: 301,
      },
      {
        source: "/rentals",
        destination: "/rentals/queensland",
        statusCode: 301,
      },
      {
        source: "/blog/5-tips-for-choosing-the-right-rental-car-for-your-queensland-road-trip",
        destination: "/blog",
        statusCode: 301,
      },
    ]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/uploads/:path*",
        headers: [
          ...securityHeaders,
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-origin",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; img-src 'self' data:; style-src 'none'; sandbox",
          },
          {
            key: "Content-Disposition",
            value: "inline",
          },
        ],
      },
    ]
  },
}

export default nextConfig
