import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TraceForge — LLM Observability',
  description: 'Trace, measure, and evaluate LLM / Agent / RAG systems',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
