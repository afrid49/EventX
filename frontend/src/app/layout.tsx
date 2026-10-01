import type { Metadata } from 'next';
import { Geist, Geist_Mono, Fraunces } from 'next/font/google';
import './globals.css';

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

const fraunces = Fraunces({
  variable: '--font-display',
  subsets: ['latin'],
  display: 'swap',
  style: ['normal', 'italic'],
  axes: ['SOFT', 'WONK', 'opsz'],
});

export const metadata: Metadata = {
  title: {
    default: 'EventX — Discover. Register. Attend.',
    template: '%s | EventX',
  },

  description:
    'EventX is an event management platform for discovering events, registering, QR check-in, attendance tracking, feedback, and digital certificates.',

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

  authors: [
    {
      name: 'EventX',
    },
  ],

  creator: 'EventX',

  metadataBase: new URL('http://localhost:3000'),

  openGraph: {
    title: 'EventX — Discover. Register. Attend.',
    description:
      'Discover events, register online, check in with QR, track attendance, submit feedback, and receive digital certificates.',
    siteName: 'EventX',
    type: 'website',
  },

  robots: {
    index: true,
    follow: true,
  },
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#03040B] text-white">
        {children}
      </body>
    </html>
  );
}