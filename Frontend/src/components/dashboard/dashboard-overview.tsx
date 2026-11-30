'use client';

import { Building2, CheckCircle2, Mail, Phone, Shield, User } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useMeQuery } from '@/hooks/use-auth';

export function DashboardOverview() {
  const { data: user, isLoading } = useMeQuery();

  if (isLoading || !user) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-md bg-muted" />
        <div className="h-40 w-full animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome, {user.fullName}
        </h1>
        <p className="text-sm text-muted-foreground">
          {user.role === 'OWNER'
            ? 'Manage your fleet workspace, listings, and bookings.'
            : 'Explore verified vehicles, send rent-to-buy offers, and manage bookings.'}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Account Profile
            </CardTitle>
            <CardDescription>Live data fetched from GET /api/v1/auth/me</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Mail className="h-4 w-4" /> Email
              </span>
              <span className="font-medium">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" /> Phone
              </span>
              <span className="font-medium">{user.phone ?? 'Not provided'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Shield className="h-4 w-4" /> Role &amp; Status
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                {user.role} · {user.status}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-primary" />
              Tenant Workspace
            </CardTitle>
            <CardDescription>Multi-tenant isolation boundary</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {user.tenant ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Company</span>
                  <span className="font-medium">{user.tenant.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Slug</span>
                  <span className="font-mono text-xs">{user.tenant.slug}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Tenant ID</span>
                  <span className="font-mono text-xs">{user.tenant.id}</span>
                </div>
              </>
            ) : (
              <p className="text-muted-foreground">
                Independent Driver account (<span className="font-mono">tenantId: null</span>).
                You can browse and rent vehicles across all active fleet owners.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
