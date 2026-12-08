import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';

import './globals.css';

import { AuthProvider } from '@/providers/auth-provider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  variable: '--font-editorial',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL;
const metadataBase = appUrl ? new URL(appUrl) : undefined;

const siteTitle = 'EventX — Discover. Register. Attend.';
const siteDescription =
  'EventX is an event management platform for discovering events, registering, QR check-in, attendance tracking, feedback, and digital certificates.';

export const metadata: Metadata = {
  metadataBase,
  title: { default: siteTitle, template: '%s | EventX' },
  description: siteDescription,
  applicationName: 'EventX',
  keywords: [
    'EventX',
    'event management',
    'event discovery',
    'event registration',
    'QR check-in',
    'attendance tracking',
    'event feedback',
    'digital certificates',
  ],
  authors: [{ name: 'EventX' }],
  creator: 'EventX',
  publisher: 'EventX',
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName: 'EventX',
    type: 'website',
    ...(metadataBase ? { url: '/' } : {}),
  },
  twitter: {
    card: 'summary',
    title: siteTitle,
    description: siteDescription,
  },
  robots: { index: true, follow: true },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={[
        geistSans.variable,
        geistMono.variable,
        instrumentSerif.variable,
        'h-full',
        'antialiased',
      ].join(' ')}
    >
      <body className="min-h-full bg-white text-slate-900">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

