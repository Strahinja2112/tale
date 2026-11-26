import Providers from "@/components/providers/providers";
import ServiceWorker from "@/components/service-worker";
import type { Metadata } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });

export const metadata: Metadata = {
  title: "Tale — your reading space",
  description: "A personal EPUB reading app.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased font-sans ${figtree.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Providers>
          {children}
          <ServiceWorker />
        </Providers>
      </body>
    </html>
  );
}
