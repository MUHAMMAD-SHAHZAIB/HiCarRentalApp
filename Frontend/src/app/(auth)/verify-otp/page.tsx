import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyOtpForm } from '@/components/auth/verify-otp-form';

export const metadata: Metadata = {
  title: 'Verify Account | HiCarRentalApp',
};

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
      <VerifyOtpForm />
    </Suspense>
  );
}
