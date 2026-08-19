import type { NextConfig } from 'next'
import path from 'node:path'

const nextConfig: NextConfig = {
  // Sibling apps in this workspace (selorg-customer-app, selorg-backend-v1.2)
  // ship their own package-lock.json, which makes Next infer the workspace
  // root higher up than this app. Pin it here so dev/build stay scoped to
  // this directory.
  outputFileTracingRoot: path.resolve(process.cwd()),
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
}

export default nextConfig
