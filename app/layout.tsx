import type { Metadata } from "next";
import localFont from "next/font/local";
import { DEFAULT_THEME, THEME_NAMES, THEME_STORAGE_KEY } from "@/lib/themes";
import "./globals.css";

const nbArchitekt = localFont({
  src: "./fonts/nb-architekt-regular.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-nb-architekt",
  display: "swap",
});

const themeInitScript = `(function(){var themes=${JSON.stringify(THEME_NAMES)};var name;try{name=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});}catch(e){}if(!name||themes.indexOf(name)===-1){name=window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"light":${JSON.stringify(DEFAULT_THEME)};}var root=document.documentElement;root.dataset.theme=name;root.style.colorScheme=name==="light"?"light":"dark";})();`;

export const metadata: Metadata = {
  metadataBase: new URL("https://lundyscript.site"),
  title: "lundyscript",
  description: "Hello World! I'm Lundy, a remote software developer doing web dev things based in Jember, Indonesia.",
  openGraph: {
    title: "lundyscript",
    description: "Hello World! I'm Lundy, a remote software developer doing web dev things based in Jember, Indonesia.",
    url: "https://lundyscript.site",
    siteName: "lundyscript",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "lundyscript",
    description: "Hello World! I'm Lundy, a remote software developer doing web dev things based in Jember, Indonesia.",
  },
};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="format-detection" content="telephone=no, date=no, email=no, address=no" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#111111" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAFAFA" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={nbArchitekt.variable}>
        {children}
      </body>
    </html>
  );
}
