import { siteUrl } from '@/lib/site-url';
import type { Metadata } from 'next';
import { Roboto_Condensed, Oswald, Geist, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { ThemeTransition } from '@/components/shared/ThemeTransition';
import { Providers } from '@/components/providers/Providers';
import { cn } from '@/lib/utils';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

// Friendly geometric sans for the internal app UI (nav, cards, dashboards).
const jakarta = Plus_Jakarta_Sans({
  variable: '--font-app',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const robotoCondensed = Roboto_Condensed({
  variable: '--font-roboto-condensed',
  subsets: ['latin'],
  weight: ['300', '400', '700'],
});

const oswald = Oswald({
  variable: '--font-oswald',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: 'North : Learn The right way',
  description:
    'Transform learning into skill mastery with AI-driven skill intelligence and structured progression.',
  icons: {
    icon: '/images/dark_themelogo.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn('font-sans', geist.variable)}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('theme-storage');
                  var root = document.documentElement;
                  root.style.setProperty('--disable-transitions', '1');
                  
                  if (stored) {
                    var parsed = JSON.parse(stored);
                    if (parsed.state && parsed.state.theme === 'light') {
                      root.classList.add('light');
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${robotoCondensed.variable} ${oswald.variable} ${jakarta.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider>
          <ThemeTransition />
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
