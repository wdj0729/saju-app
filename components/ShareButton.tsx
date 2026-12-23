'use client';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import ShareCard from '@/components/ShareCard';
import type { ShareCardProps } from '@/components/ShareCard';

interface ShareButtonProps {
  cardProps: ShareCardProps;
  filename: string;
  shareTitle: string;
}

export default function ShareButton({ cardProps, filename, shareTitle }: ShareButtonProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [shareError, setShareError] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);

  async function handleShare() {
    if (isCapturing) return;
    setIsCapturing(true);
    setShareError('');
    flushSync(() => setShowCard(true));
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(cardRef.current!, {
        useCORS: true,
        backgroundColor: '#1e1e2e',
        scale: window.devicePixelRatio || 2,
      });
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('캡처 실패'))), 'image/png');
      });
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: shareTitle });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 100);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('공유 실패:', err);
      setShareError('공유에 실패했어요. 다시 시도해주세요.');
      setTimeout(() => setShareError(''), 3000);
    } finally {
      setShowCard(false);
      setIsCapturing(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      {showCard && <ShareCard ref={cardRef} {...cardProps} />}
      <button
        onClick={handleShare}
        disabled={isCapturing}
        className="bg-card text-muted py-3 px-4 rounded-2xl text-sm font-medium whitespace-nowrap w-full hover:bg-card-hover transition-colors disabled:opacity-50"
        aria-label="결과 공유하기"
      >
        {isCapturing ? '만드는 중…' : '🖼 이미지 공유'}
      </button>
      {shareError && (
        <p className="text-xs text-center" style={{ color: '#ff6b6b' }}>
          {shareError}
        </p>
      )}
    </div>
  );
}
