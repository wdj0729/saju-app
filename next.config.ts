import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  compress: false,
  // 예전에는 사주 입력 화면이 /saju였다. 쿼리는 그대로 넘어간다.
  redirects: async () => [{ source: '/saju', destination: '/', permanent: false }],
};

export default nextConfig;
