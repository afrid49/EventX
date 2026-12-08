'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import AppShell from '@/components/app-shell/AppShell';
import { useAuth } from '@/providers/auth-provider';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [loading, isAuthenticated, router]);

  if (loading) {
    return (
      <div className="eventx grid min-h-screen place-items-center bg-slate-50 text-slate-600">
        <div className="flex flex-col items-center gap-5">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 rounded-full border-2 border-slate-200" />
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-indigo-600 border-r-cyan-400" />
            <span className="absolute inset-4 rounded-full bg-indigo-600" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Loading workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return <AppShell>{children}</AppShell>;
}