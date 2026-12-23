'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const RELOAD_EVENT = 'saju:session-reload';

/** 같은 화면에서 세션을 새로 저장한 뒤 다시 읽게 한다. router.refresh()는 화면의 상태를 바꾸지 않는다. */
export function reloadSession(): void {
  window.dispatchEvent(new Event(RELOAD_EVENT));
}

export function useSessionOrRedirect<T>(
  loader: () => T | null,
  redirectPath: string | null,
  onLoaded?: (session: T) => void
): T | null | 'not-found' {
  const router = useRouter();
  const onLoadedRef = useRef(onLoaded);

  useEffect(() => {
    onLoadedRef.current = onLoaded;
  });

  const [session, setSession] = useState<T | null | 'not-found'>(null);

  useEffect(() => {
    function load() {
      const s = loader();
      if (!s) {
        if (redirectPath === null) {
          setSession('not-found');
        } else {
          router.replace(redirectPath);
        }
        return;
      }
      setSession(s);
      onLoadedRef.current?.(s);
    }

    load();
    window.addEventListener(RELOAD_EVENT, load);
    return () => window.removeEventListener(RELOAD_EVENT, load);
  }, [loader, router, redirectPath]);

  return session;
}
