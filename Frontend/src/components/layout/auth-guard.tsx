'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { APP_ROUTES } from '@/constants/routes.constants';
import { useMeQuery } from '@/hooks/use-auth';
import { useAuthStore } from '@/stores/auth.store';

export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const accessToken = useAuthStore((s) => s.accessToken);
  const { isLoading, isError } = useMeQuery();

  useEffect(() => {
    if (!hasHydrated) return;
    if (!accessToken || isError) {
      router.replace(APP_ROUTES.AUTH.LOGIN);
    }
  }, [hasHydrated, accessToken, isError, router]);

  if (!hasHydrated || !accessToken || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
