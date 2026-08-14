import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Ottodot Trial Booking Reliability System',
  description: 'Role-based trial booking system with high-concurrency seat protection and mock payment.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Navbar />
          <main>{children}</main>
          <footer className="footer">
            <div className="container">
              <p>Ottodot Trial Booking Engine • Built with Next.js App Router, tRPC, NextAuth & Prisma SQLite</p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
