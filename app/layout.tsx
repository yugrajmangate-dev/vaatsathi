import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted Noto Sans Devanagari (SIL OFL 1.1, see app/fonts/OFL.txt).
// Local files, not next/font/google, so dev and build work with no network (on the train).
const latin = localFont({
  src: "./fonts/NotoSansDevanagari-Latin-Variable.woff2",
  variable: "--font-latin",
  weight: "100 900",
  display: "swap",
});

const devanagari = localFont({
  src: "./fonts/NotoSansDevanagari-Devanagari-Variable.woff2",
  variable: "--font-deva",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VaatSathi | Pink Line guide in your language",
  description:
    "VaatSathi: a Marathi, Hindi and English companion for riders on Pune Metro's Pink Line.",
};

export const viewport: Viewport = {
  themeColor: "#0b0b12",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${latin.variable} ${devanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
