import { SkeletonBox, SkeletonHeader } from '@/components/Skeleton';

export function FortuneCalendarSkeleton() {
  return (
    <div className="flex flex-col flex-1">
      <SkeletonHeader titleWidth="w-28" />
      <div className="flex flex-col gap-4 px-4 py-6 flex-1">
        <SkeletonBox className="h-80 w-full rounded-2xl" />
        <SkeletonBox className="h-44 w-full rounded-2xl" />
      </div>
    </div>
  );
}
