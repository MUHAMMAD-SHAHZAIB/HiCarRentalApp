'use client';

import {
  Building2,
  Car,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { Button } from '@/components/ui/button';
import { APP_ROUTES } from '@/constants/routes.constants';
import { useLogoutMutation } from '@/hooks/use-auth';
import { useAuthStore } from '@/stores/auth.store';

export function DashboardShell({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const logout = useLogoutMutation();

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 md:flex-row">
      <aside className="flex w-full flex-col border-b border-border bg-card md:w-64 md:border-r md:border-b-0">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <BrandLogo href={APP_ROUTES.DASHBOARD.ROOT} />
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-4" aria-label="Dashboard navigation">
          <Link
            href={APP_ROUTES.DASHBOARD.ROOT}
            className="flex items-center gap-2.5 rounded-lg bg-[#F58200]/10 px-3 py-2 text-sm font-medium text-[#F58200]"
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Overview</span>
          </Link>
          <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-2.5">
              <Car className="h-4 w-4" />
              <span>{user?.role === 'OWNER' ? 'Fleet Listings' : 'Explore Cars'}</span>
            </span>
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">
              Soon
            </span>
          </div>
        </nav>

        <div className="border-t border-border p-4">
          {user?.tenant && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-muted/60 px-3 py-2 text-xs">
              <Building2 className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{user.tenant.name}</p>
                <p className="truncate text-muted-foreground">{user.tenant.slug}</p>
              </div>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start gap-2"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <LogOut className="h-4 w-4" />
            <span>{logout.isPending ? 'Signing out...' : 'Sign out'}</span>
          </Button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>
              {user?.role === 'OWNER' ? 'Owner Workspace' : 'Driver Marketplace'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 text-sm sm:flex">
              <UserCircle2 className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium text-foreground">{user?.fullName}</span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
