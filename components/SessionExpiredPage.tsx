import Link from 'next/link';

export default function SessionExpiredPage() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 text-center gap-4">
      <span className="text-4xl" aria-hidden="true">
        🔮
      </span>
      <h1 className="text-base font-semibold text-primary">먼저 생년월일을 알려주세요</h1>
      <p className="text-sm text-muted leading-relaxed">
        한 번만 입력하면
        <br />
        바로 결과를 볼 수 있어요
      </p>
      <Link
        href="/"
        className="mt-2 px-6 py-3 rounded-2xl bg-primary-gradient text-white text-sm font-semibold"
      >
        생년월일 입력하기
      </Link>
    </main>
  );
}
