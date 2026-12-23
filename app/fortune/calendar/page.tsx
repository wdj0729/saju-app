import type { Metadata } from 'next';
import FortuneCalendarLoader from './FortuneCalendarLoader';

export const metadata: Metadata = {
  title: '30일 운세 캘린더',
  description: '오늘부터 30일 동안의 운세 점수와 할 일, 피할 일을 달력으로 확인하세요.',
};

export default function FortuneCalendarPage() {
  return <FortuneCalendarLoader />;
}
