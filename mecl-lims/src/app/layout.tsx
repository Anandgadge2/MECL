// MECL LIMS — Primary Application Root Layout
import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';

// Inter is optimized for small text, body fonts, and form elements
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

// Outfit is a modern geometric sans-serif optimized for display text, headers, and dashboard metrics
const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MECL LIMS — Laboratory Information Management System',
  description: 'Closed-source Enterprise Laboratory Information Management System for Mineral Exploration and Consultancy Limited (MECL). Supports sample registration, QR generation, job allotment, result validation, and report printing.',
  icons: {
    icon: '/favicon.ico',
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f8fafc] text-[#0f172a] font-sans">
        {children}
      </body>
    </html>
  );
}
