// components/whatsapp-guard.tsx
'use client';

import { useWhatsAppConfig } from '../hooks/use-whatsapp-config';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function WhatsAppGuard({ children }: { children: React.ReactNode }) {
  const { data, isLoading } = useWhatsAppConfig();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || pathname === '/settings/whatsapp') return;

    if (data && !data.isConfigured) {
      router.push('/settings/whatsapp');
    }
  }, [data, isLoading, pathname, router]);

  return <>{children}</>;
}