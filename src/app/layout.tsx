// src/app/layout.tsx
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono, Newsreader } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/features/auth/hooks/useAuthSession';
import { ThemeProvider } from '@/features/theme/ThemeProvider';
import { Toaster } from 'sonner';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-newsreader',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Northstar Workspace',
    template: '%s | Northstar Workspace',
  },
  description: 'The all-in-one university workspace for students, faculty, and administrators.',
  applicationName: 'Northstar Workspace',
  keywords: ['university', 'campus', 'workspace', 'education', 'student portal'],
  authors: [{ name: 'Northstar Campus Team' }],
};

export const viewport: Viewport = {
  themeColor: '#1e293b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${newsreader.variable}`}
    >
      <body className="font-sans antialiased bg-white dark:bg-[#070a11] text-slate-900 dark:text-slate-100">
        {/* Skip-to-content link for keyboard/screen-reader users */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-md focus:outline-none"
        >
          Skip to main content
        </a>
        {/* AuthProvider & ThemeProvider wrap the whole app */}
        <ThemeProvider>
          <AuthProvider>
            <main id="main-content">
              {children}
            </main>
            {/* 🔔 Clean Toast Notification Container */}
            <Toaster position="top-right" richColors />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
