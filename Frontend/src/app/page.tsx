import { ArrowRight, Building2, Car, CheckCircle2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { BrandLogo } from '@/components/common/brand-logo';
import { ThemeToggle } from '@/components/common/theme-toggle';
import { UNSPLASH_IMAGES } from '@/constants/app.constants';
import { APP_ROUTES } from '@/constants/routes.constants';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6 sm:px-10">
        <BrandLogo />
        <div className="flex items-center gap-3">
          <Link
            href={APP_ROUTES.AUTH.LOGIN}
            className="rounded-lg px-3.5 py-2 text-sm font-medium text-foreground hover:bg-muted"
          >
            Login
          </Link>
          <Link
            href={APP_ROUTES.AUTH.REGISTER}
            className="rounded-full bg-[#F58200] px-5 py-2 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90"
          >
            Sign Up
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 px-6 py-12 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <CheckCircle2 className="h-3.5 w-3.5" />
              HiCar Multi-Tenant Fleet &amp; Rental SaaS
            </span>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              List Your Fleet.{' '}
              <span className="text-[#F58200]">Drive With Confidence.</span>
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Fleet Owners manage vehicles, driver verification, and payouts in an
              isolated tenant workspace. Drivers explore cars, submit rent-to-buy
              offers, and sign digital contracts seamlessly.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={APP_ROUTES.AUTH.REGISTER}
                className="inline-flex items-center gap-2 rounded-lg bg-[#F58200] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={APP_ROUTES.DASHBOARD.ROOT}
                className="inline-flex items-center gap-2 rounded-lg border border-[#F58200] bg-card px-5 py-2.5 text-sm font-medium text-[#F58200] hover:bg-accent"
              >
                Open Dashboard
              </Link>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
            <Image
              src={UNSPLASH_IMAGES.HERO_FLEET_CAR}
              alt="HiCar Fleet Showcase Vehicle"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F58200]/10 text-[#F58200]">
              <Building2 className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold">Owner Side</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Dedicated tenant workspace, step-by-step car listing, driver background
              checks, and automated payout tracking.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#146EB4]/10 text-[#146EB4]">
              <Car className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold">Driver Side</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore fleet listings, send rent-to-buy offers, manage active bookings,
              and sign digital rental agreements.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
