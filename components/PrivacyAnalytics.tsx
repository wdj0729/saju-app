'use client';

import { Analytics } from '@vercel/analytics/next';

/** 예전 공유 링크(?d=)에 담긴 생년월일시가 방문 통계로 전송되지 않도록 주소의 쿼리를 지운다. */
export default function PrivacyAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: event.url.split(/[?#]/)[0] })} />;
}
