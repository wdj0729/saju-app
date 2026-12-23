'use client';

import { useEffect, useState } from 'react';

/** 브라우저에 있는 세션을 화면이 뜬 뒤에 읽는다. 읽기 전에는 null이다. */
export function useStoredSession<T>(loader: () => T | null): T | null | 'not-found' {
  const [session, setSession] = useState<T | null | 'not-found'>(null);

  useEffect(() => setSession(loader() ?? 'not-found'), [loader]);

  return session;
}
