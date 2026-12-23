import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import ServiceWorkerRegistrar from '@/components/ServiceWorkerRegistrar';
import BottomNav from '@/components/BottomNav';
import PrivacyAnalytics from '@/components/PrivacyAnalytics';
import SiteFooter from '@/components/SiteFooter';
import PageTransition from '@/components/PageTransition';
import { getSiteUrl } from '@/lib/site-url';
import { THEME_SCRIPT } from '@/lib/theme';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const defaultDescription =
  '생년월일시 입력만으로 AI가 분석하는 사주팔자. 오늘 운세·신년운세·궁합까지.';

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

// 신년운세 연도처럼 날짜에 따라 바뀌는 문구가 빌드 시점에 고정되지 않도록 한 시간마다 다시 만든다.
export const revalidate = 3600;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} h-full antialiased`}
      // 아래 스크립트가 React보다 먼저 data-theme을 넣는다.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="bg-base min-h-screen text-primary">
        <ServiceWorkerRegistrar />
        <div className="max-w-md mx-auto min-h-screen flex flex-col pb-20">
          <PageTransition>{children}</PageTransition>
          <SiteFooter />
        </div>
        <BottomNav />
        <PrivacyAnalytics />
      </body>
    </html>
  );
}
