import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { MainLayout } from "../components/layout/MainLayout";
import QueryProvider from "../components/providers/QueryProvider";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "BMS - Capital Solutions",
  description: "BMS Capital Solutions - Empowering Your Financial Future",
  icons: {
    icon: "/bms-logo-verified.png",
    apple: "/bms-logo-verified.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${dmSans.variable} antialiased font-dm-sans bg-app-background transition-colors`}
        suppressHydrationWarning
      >
        {/* <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const storedTheme = localStorage.getItem("theme");
                  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  const isDark = storedTheme === "dark" || (!storedTheme && prefersDark);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        /> */}
        <QueryProvider>
          <MainLayout>
            {children}
          </MainLayout>
        </QueryProvider>
      </body>
    </html>
  );
}
