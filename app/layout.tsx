import type { ReactNode } from 'react';
import './globals.css';

export const metadata = {
  title: 'Health Diary',
  description: '환자 보관형 디지털 건강수첩 MVP',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
