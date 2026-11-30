import { CarFront } from 'lucide-react';
import Link from 'next/link';
import { APP_ROUTES } from '@/constants/routes.constants';
import { cn } from '@/lib/utils';

export function BrandLogo({
  href = APP_ROUTES.HOME,
  inverted = false,
}: {
  href?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2 font-bold tracking-tight',
        inverted ? 'text-white' : 'text-foreground',
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F58200] text-white shadow-xs">
        <CarFront className="h-4.5 w-4.5" />
      </span>
      <span className="text-xl">HiCar</span>
    </Link>
  );
}
