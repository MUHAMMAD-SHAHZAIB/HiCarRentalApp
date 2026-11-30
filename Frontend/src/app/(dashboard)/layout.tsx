import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/layout/auth-guard';
import { DashboardShell } from '@/components/layout/dashboard-shell';

export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <DashboardShell>{children}</DashboardShell>
    </AuthGuard>
  );
}
