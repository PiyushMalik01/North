import { siteUrl } from '@/lib/site-url';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ThemeProvider } from '@/components/shared/ThemeProvider';
import { Providers } from '@/components/providers/Providers';
import { cn } from '@/lib/utils';

// Latin variable fonts, kept in the repo so a build never needs the network.
// All four are under the SIL Open Font License (see ./fonts/LICENSE.md).
const geist = localFont({ src: './fonts/geist.woff2', weight: '100 900', variable: '--font-sans' });

// Friendly geometric sans for the internal app UI (nav, cards, dashboards).
const jakarta = localFont({
  src: './fonts/plus-jakarta-sans.woff2',
  weight: '400 800',
  variable: '--font-app',
});

const robotoCondensed = localFont({
  src: './fonts/roboto-condensed.woff2',
  weight: '300 700',
  variable: '--font-roboto-condensed',
});

const oswald = localFont({
  src: './fonts/oswald.woff2',
  weight: '400 700',
  variable: '--font-oswald',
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
    <html
      lang="en"
      suppressHydrationWarning
      // The font variables sit on <html> because :root tokens in globals.css read them.
      className={cn(
        'font-sans',
        geist.variable,
        robotoCondensed.variable,
        oswald.variable,
        jakarta.variable
      )}
    >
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
                  // Section 13: the signed-in app's own theme and accent, saved
                  // by AppAppearance, set before paint so there is no flash.
                  var app = JSON.parse(localStorage.getItem('north-app-appearance') || 'null');
                  if (app && (app.theme === 'dark' || app.theme === 'light')) root.dataset.appTheme = app.theme;
                  if (app && /^[a-z]{1,12}$/.test(app.accent)) root.dataset.accent = app.accent;
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <ThemeProvider>
          <Providers>{children}</Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
