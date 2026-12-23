import type { Metadata } from 'next';
import BackButton from '@/components/BackButton';

export const metadata: Metadata = {
  title: '개인정보 처리 안내',
  description: '사주팔자 서비스가 어떤 정보를 어떻게 다루는지 안내합니다.',
};

const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

const SECTIONS: { title: string; items: string[] }[] = [
  {
    title: '이 기기에만 저장하는 정보',
    items: [
      '이름, 성별, 생년월일시, 태어난 지역은 사용 중인 브라우저 탭에만 두고, 탭을 닫으면 지워져요. 회원 가입이나 서버 계정은 없어요.',
      '사주는 브라우저 안에서 계산하고, 입력한 정보를 서버로 보내지 않아요.',
      '예전에 저장한 프로필과 메모, 사주 대화, AI 풀이는 직접 지우기 전까지 브라우저에 남아 있어요. 브라우저의 사이트 데이터를 지우면 모두 삭제돼요.',
      '예전에 만든 AI 풀이 글은 서버 캐시에 최대 30일간 남았다가 지워져요.',
    ],
  },
  {
    title: '자동으로 처리하는 정보',
    items: [
      '서비스 개선을 위해 Vercel Web Analytics로 방문한 페이지 등 이용 통계를 수집해요. 주소에 포함된 생년월일시 정보는 제외해요.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex flex-col flex-1">
      <header className="flex items-center gap-3 px-4 min-h-14 border-b border-border">
        <BackButton href="/" label="뒤로" />
        <h1 className="text-sm font-semibold text-primary">개인정보 처리 안내</h1>
      </header>
      <div className="flex flex-col gap-4 px-4 py-6">
        {SECTIONS.map(({ title, items }) => (
          <section key={title} className="bg-card rounded-2xl p-4">
            <h2 className="text-sm font-semibold text-primary mb-2">{title}</h2>
            <ul className="flex flex-col gap-2 list-disc pl-4">
              {items.map((item) => (
                <li key={item} className="text-xs text-muted leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {contactEmail && (
          <p className="text-xs text-muted text-center">
            문의: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
          </p>
        )}
      </div>
    </div>
  );
}
