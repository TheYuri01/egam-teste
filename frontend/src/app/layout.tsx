import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AppLayoutWrapper } from '@/components/layout/AppLayoutWrapper';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Instituto Genésio Antônio Mendes',
  description: 'Sistema de gestão de projetos sociais do IGAM.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>
        <AppLayoutWrapper>{children}</AppLayoutWrapper>
      </body>
    </html>
  );
}