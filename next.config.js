/** @type {import('next').NextConfig} */
const nextConfig = {
  // output: 'export',
  // distDir: './dist', 
  // Local player phones must never ship in a build.
  outputFileTracingExcludes: { '*': ['.data/**'] },
  experimental: {
    testProxy: true,
  },
}

module.exports = nextConfig