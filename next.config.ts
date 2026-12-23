import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  compress: false,
  // 예전 사주 입력 주소와 없앤 화면의 주소. 저장해 둔 링크가 404로 끝나지 않게 한다.
  redirects: async () => [
    { source: '/saju', destination: '/', permanent: false },
    { source: '/fortune/:path*', destination: '/', permanent: false },
    { source: '/compatibility/:path*', destination: '/', permanent: false },
    { source: '/profiles', destination: '/', permanent: false },
    { source: '/saju/share', destination: '/', permanent: false },
    { source: '/privacy', destination: '/', permanent: false },
  ],
};

export default nextConfig;
