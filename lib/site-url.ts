/**
 * 사이트맵, robots.txt, 공유 미리보기에 쓰는 기준 주소(끝의 / 제외). 서버에서만 사용한다.
 * 설정이 없으면 Vercel이 제공하는 프로덕션 도메인을 쓴다.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercelHost ? `https://${vercelHost}` : 'http://localhost:3000';
}
