'use client';

import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith('/') || rawNext.startsWith('//')) {
    return '/dashboard';
  }
  return rawNext;
}

export default function RefreshSessionPage() {
  const searchParams = useSearchParams();
  const hasAttempted = useRef(false);

  useEffect(() => {
    if (hasAttempted.current) return;
    hasAttempted.current = true;

    const nextPath = getSafeNextPath(searchParams.get('next'));

    async function refreshSession() {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          credentials: 'include',
        });

        if (res.ok) {
          window.location.replace(nextPath);
          return;
        }
      } catch (error) {
        console.error('[CLIENT_REFRESH_ERROR]', error);
      }

      window.location.replace('/login');
    }

    refreshSession();
  }, [searchParams]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50 p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
        <p className="text-sm font-medium text-slate-600">Restoring your session...</p>
      </div>
    </div>
  );
}