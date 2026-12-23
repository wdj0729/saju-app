'use client';

import dynamic from 'next/dynamic';
import { FortuneCalendarSkeleton } from './FortuneCalendarSkeleton';

const FortuneCalendarContent = dynamic(() => import('./FortuneCalendarContent'), {
  ssr: false,
  loading: () => <FortuneCalendarSkeleton />,
});

export default function FortuneCalendarLoader() {
  return <FortuneCalendarContent />;
}
