'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { OTP_PURPOSES } from '@/constants/app.constants';
import { APP_ROUTES } from '@/constants/routes.constants';
import {
  useResendOtpMutation,
  useVerifyOtpMutation,
} from '@/hooks/use-auth';
import {
  verifyOtpSchema,
  type VerifyOtpFormValues,
} from '@/schemas/auth.schema';

export function VerifyOtpForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get('email') ?? '';
  const devOtp = searchParams.get('devOtp');

  const verifyMutation = useVerifyOtpMutation();
  const resendMutation = useResendOtpMutation();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      email: initialEmail,
      code: '',
    },
  });

  const currentEmail = useWatch({ control, name: 'email' });

  const onSubmit = (values: VerifyOtpFormValues) => {
    verifyMutation.mutate(values);
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Verify your account</CardTitle>
        <CardDescription>
          Enter the 6-digit verification code to activate your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {devOtp && (
          <div className="mb-4 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground">
            Development OTP: <span className="font-mono font-semibold">{devOtp}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="verify-email">Email Address</Label>
            <Input
              id="verify-email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
            {errors.email && (
              <p className="text-xs text-destructive" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="verify-code">Verification Code</Label>
            <p id="verify-code-hint" className="text-xs text-muted-foreground">
              Enter the 6-digit code sent to your email.
            </p>
            <Input
              id="verify-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              enterKeyHint="done"
              aria-describedby="verify-code-hint"
              placeholder="123456"
              required
              className="font-mono text-base tracking-[0.35em]"
              aria-invalid={Boolean(errors.code)}
              {...register('code')}
            />
            {errors.code && (
              <p className="text-xs text-destructive" role="alert">
                {errors.code.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={verifyMutation.isPending}
          >
            {verifyMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Verify Account
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={!currentEmail || resendMutation.isPending}
            onClick={() =>
              resendMutation.mutate({
                email: currentEmail,
                purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
              })
            }
            className="font-medium text-primary hover:underline disabled:opacity-50"
          >
            {resendMutation.isPending ? 'Sending...' : 'Resend code'}
          </button>
          <Link
            href={APP_ROUTES.AUTH.LOGIN}
            className="text-muted-foreground hover:text-foreground hover:underline"
          >
            Back to Sign In
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
