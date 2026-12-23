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
      'AI 풀이 결과는 생년월일시와 함께 같은 브라우저에 저장해요. 30일이 지나면 다시 쓰지 않아요.',
      '브라우저의 사이트 데이터를 지우면 모두 삭제돼요. 예전에 저장한 프로필과 메모, 사주 대화도 함께 지워져요.',
    ],
  },
  {
    title: 'AI 기능을 쓸 때 전송하는 정보',
    items: [
      'AI 분석 버튼을 누르면 성별, 생년월일시, 태어난 지역이 서버로 전송돼요. 이름은 보내지 않아요.',
      '서버는 계산한 사주와 성별, 출생 연도, 나이를 AI 제공사인 Anthropic(미국)에 보내 풀이를 만들어요.',
      '같은 사주의 풀이를 빠르게 보여주려고 풀이 글을 최대 30일간 서버 캐시(Upstash)에 보관해요.',
    ],
  },
  {
    title: '자동으로 처리하는 정보',
    items: [
      '과도한 요청을 막기 위해 접속 IP별 요청 횟수를 최대 이틀 정도 보관해요.',
      'AI 풀이가 얼마나 쓰이는지 알기 위해 이용 횟수를 월 단위로 더해요. 누가 썼는지, 무엇을 입력했는지는 함께 저장하지 않아요.',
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
