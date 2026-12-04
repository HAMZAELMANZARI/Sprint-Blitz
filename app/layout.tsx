import type { Metadata, Viewport } from 'next';
import { Wix_Madefor_Display, Instrument_Sans, Red_Hat_Mono, Inter } from 'next/font/google';
import './globals.css';

const wixMadefor = Wix_Madefor_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-wix-madefor',
  display: 'swap',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  weight: ['500'],
  variable: '--font-red-hat-mono',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F9F9FA' },
    { media: '(prefers-color-scheme: dark)', color: '#111415' },
  ],
};

export const metadata: Metadata = {
  title: 'Sprint Blitz — Sprint 24: Core Updates',
  description: 'Agile sprint board, backlog grooming, sprint planning, and team workload workspace.',
  openGraph: {
    title: 'Sprint Blitz — Sprint 24: Core Updates',
    description: 'Agile sprint board, backlog grooming, sprint planning, and team workload workspace.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sprint Blitz — Sprint 24: Core Updates',
    description: 'Agile sprint board, backlog grooming, sprint planning, and team workload workspace.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${wixMadefor.variable} ${instrumentSans.variable} ${redHatMono.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('sb_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}" }} />
      </head>
      <body
        className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface antialiased selection:bg-light-secondary-container selection:text-light-on-secondary-container dark:selection:bg-dark-secondary-container dark:selection:text-dark-on-secondary-container"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
