import type { Metadata } from "next";
import { Great_Vibes, Inter, Playfair_Display } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const script = Great_Vibes({ subsets: ["latin"], weight: "400", variable: "--font-greatvibes" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Date or No Date", template: "%s · Date or No Date" },
  description:
    "A romantic twist on a classic game show. Fill ten love letters with date ideas, send the link to your partner, and let fate pick your next date.",
  openGraph: {
    title: "Date or No Date",
    description: "Ten love letters. One date. Will you keep yours or swap?",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable} ${script.variable}`}>
      <body>
        <Header />
        {children}
        <footer className="page py-10 text-center text-xs text-cream/40">
          Made with love · Date or No Date
        </footer>
      </body>
    </html>
  );
}
