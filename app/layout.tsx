import type { Metadata, Viewport } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';
import SiteFooter from '@/components/SiteFooter';
import PageTransition from '@/components/PageTransition';
import { getSiteUrl } from '@/lib/site-url';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const defaultDescription = '생년월일시만 입력하면 쉬운 말로 풀어주는 사주팔자.';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: '사주팔자',
    template: '%s — 사주팔자',
  },
  description: defaultDescription,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: '사주팔자',
  },
  icons: {
    apple: '/icon-192.png',
  },
  openGraph: {
    type: 'website',
    siteName: '사주팔자',
    locale: 'ko_KR',
    title: {
      default: '사주팔자',
      template: '%s — 사주팔자',
    },
    description: defaultDescription,
  },
  twitter: {
    card: 'summary_large_image',
    title: {
      default: '사주팔자',
      template: '%s — 사주팔자',
    },
    description: defaultDescription,
  },
};

// 연도나 나이처럼 날짜에 따라 바뀌는 문구가 빌드 시점에 고정되지 않도록 한 시간마다 다시 만든다.
export const revalidate = 3600;

export const viewport: Viewport = {
  themeColor: '#1e1e2e',
  // 홈 화면에 추가해서 열면 화면이 시계와 노치 아래까지 펼쳐진다. 그만큼은 screen-space로 띄운다.
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${geistSans.variable} h-full antialiased`}>
      <body className="bg-base min-h-screen text-primary">
        <ServiceWorkerRegistrar />
        <div className="screen-space max-w-md mx-auto min-h-screen flex flex-col">
          <PageTransition>{children}</PageTransition>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
