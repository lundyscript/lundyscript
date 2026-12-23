import type { Metadata } from "next";
import { Fira_Code } from "next/font/google";
import localFont from "next/font/local";
import { DEFAULT_THEME, THEME_STORAGE_KEY, THEME_VARS } from "@/lib/themes";
import "./globals.css";

const firaCode = Fira_Code({
  subsets: ["latin"],
  variable: "--font-fira-code",
});

const mesloNf = localFont({
  src: [
    {
      path: "./fonts/meslo-lgs-nf-regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/meslo-lgs-nf-italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/meslo-lgs-nf-bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/meslo-lgs-nf-bold-italic.woff2",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-meslo-nf",
  display: "swap",
});

const themeInitScript = `(function(){try{var themes=${JSON.stringify(THEME_VARS)};var name=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})||${JSON.stringify(DEFAULT_THEME)};var vars=themes[name];if(!vars){name=${JSON.stringify(DEFAULT_THEME)};vars=themes[name];}var root=document.documentElement;root.dataset.theme=name;for(var key in vars){root.style.setProperty(key,vars[key]);}}catch(e){}})();`;

export const metadata: Metadata = {
  title: "lundyscript",
  description: "Hello World! I'm Lundy, a remote software developer doing web dev things based in Jember, Indonesia.",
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
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" type="image/<generated>" sizes="<generated>" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className={`${firaCode.variable} ${mesloNf.variable}`}>
        {children}
      </body>
    </html>
  );
}
