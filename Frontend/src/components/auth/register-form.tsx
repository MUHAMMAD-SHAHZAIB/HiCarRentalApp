'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Car, Eye, EyeOff, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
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
import { APP_ROUTES } from '@/constants/routes.constants';
import { useRegisterMutation } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  registerSchema,
  type RegisterFormValues,
} from '@/schemas/auth.schema';

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegisterMutation();

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'OWNER',
      fullName: '',
      companyName: '',
      email: '',
      phone: '',
      password: '',
    },
  });

  const selectedRole = useWatch({ control, name: 'role' });
  const isDriver = selectedRole === 'DRIVER';

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate({
      ...values,
      phone: values.phone || undefined,
      companyName: values.role === 'OWNER' ? values.companyName : undefined,
    });
  };

  return (
    <Card className="w-full max-w-md border-0 shadow-xl">
      <CardHeader className="pb-4">
        <CardTitle className="text-2xl font-semibold">Sign Up</CardTitle>
        <CardDescription>
          Create your HiCar account as a Fleet Owner or Driver.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div
            className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted p-1"
            role="group"
            aria-label="Account role"
          >
            <button
              type="button"
              onClick={() => setValue('role', 'DRIVER', { shouldValidate: true })}
              className={cn(
                'flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isDriver
                  ? 'bg-[#146EB4] text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Car className="h-4 w-4" />
              <span>Driver</span>
            </button>
            <button
              type="button"
              onClick={() => setValue('role', 'OWNER', { shouldValidate: true })}
              className={cn(
                'flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                !isDriver
                  ? 'bg-[#F58200] text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Building2 className="h-4 w-4" />
              <span>Owner</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-fullname">Full Name*</Label>
            <Input
              id="register-fullname"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              placeholder="Ali Khan"
              required
              aria-invalid={Boolean(errors.fullName)}
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="text-xs text-destructive" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          {!isDriver && (
            <div className="space-y-1.5">
              <Label htmlFor="register-company">Company / Fleet Name*</Label>
              <Input
                id="register-company"
                type="text"
                autoComplete="organization"
                enterKeyHint="next"
                placeholder="Khan Fleet Rentals"
                required
                aria-invalid={Boolean(errors.companyName)}
                {...register('companyName')}
              />
              {errors.companyName && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.companyName.message}
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email*</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="owner@hicarrental.com"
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
            <Label htmlFor="register-phone">Phone Number (Optional)</Label>
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              enterKeyHint="next"
              placeholder="+923001234567"
              aria-invalid={Boolean(errors.phone)}
              {...register('phone')}
            />
            {errors.phone && (
              <p className="text-xs text-destructive" role="alert">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">Password*</Label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="done"
                placeholder="Minimum 8 characters"
                required
                className="pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className={cn(
              'w-full text-white',
              isDriver
                ? 'bg-[#146EB4] hover:bg-[#146EB4]/90'
                : 'bg-[#F58200] hover:bg-[#F58200]/90',
            )}
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {isDriver ? 'Sign Up as Driver' : 'Sign Up as Owner'}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link
            href={APP_ROUTES.AUTH.LOGIN}
            className="font-medium text-primary hover:underline"
          >
            Login
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
