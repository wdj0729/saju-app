import type { Metadata } from 'next';
import ProfilesContent from './ProfilesContent';

export const metadata: Metadata = {
  title: '저장된 프로필',
  description: '저장한 사람의 사주를 열어 보고 메모와 즐겨찾기를 관리합니다.',
};

export default function ProfilesPage() {
  return <ProfilesContent />;
}
