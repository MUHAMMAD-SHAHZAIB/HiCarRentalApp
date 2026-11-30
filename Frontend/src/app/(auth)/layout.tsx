'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { UNSPLASH_IMAGES } from '@/constants/app.constants';
import { APP_ROUTES } from '@/constants/routes.constants';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isRegister = pathname?.includes('/register');

  return (
    <div
      className="relative flex min-h-screen flex-col bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: `linear-gradient(rgba(19, 19, 19, 0.45), rgba(19, 19, 19, 0.55)), url('${UNSPLASH_IMAGES.AUTH_COASTAL_BG}')`,
      }}
    >
      <header className="relative z-10 flex h-16 items-center justify-between px-6 sm:px-10">
        <BrandLogo inverted />
        <div className="flex items-center gap-3">
          <Link
            href={isRegister ? APP_ROUTES.AUTH.LOGIN : APP_ROUTES.AUTH.REGISTER}
            className="rounded-full bg-[#F58200] px-5 py-2 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90"
          >
            {isRegister ? 'Login' : 'Sign Up'}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
