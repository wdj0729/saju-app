import Link from 'next/link';
import ThemePicker from './ThemePicker';

export default function SiteFooter() {
  return (
    <footer className="px-4 py-6 text-center text-xs text-muted leading-relaxed">
      <ThemePicker />
      <p>
        사주와 운세 풀이는 재미와 참고를 위한 것이에요. 건강·법률·투자처럼 중요한 결정은 전문가와
        상의하세요.
      </p>
      <Link href="/privacy" className="inline-flex items-center min-h-11 px-3 underline">
        개인정보 처리 안내
      </Link>
    </footer>
  );
}
