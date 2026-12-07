import type { NextConfig } from 'next';
import { publicPagePaths, siteOrigin } from './lib/site-origin.ts';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  headers() {
    return publicPagePaths.map((path) => ({
      source: path,
      headers: [{ key: 'Link', value: `<${new URL(path, siteOrigin).href}>; rel="canonical"` }],
    }));
  },
  experimental: {
    serverActions: { bodySizeLimit: '5mb' },
  },
};

export default nextConfig;
