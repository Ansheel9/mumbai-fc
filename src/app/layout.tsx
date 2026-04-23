import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { DevToolsBlocker } from "@/components/DevToolsBlocker";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mumbai FC – Mumbai Football Club District Association",
  description: "Official website of Mumbai Football Club District Association",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth">
      <body className={`${inter.className} min-h-full flex flex-col bg-white text-gray-900 antialiased`}>
        <Providers>
          <DevToolsBlocker />
          {children}
        </Providers>
      </body>
    </html>
  );
}
