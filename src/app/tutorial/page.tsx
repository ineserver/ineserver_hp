import type { Metadata } from 'next';
import TutorialClientPage from '@/components/TutorialClientPage';

export const metadata: Metadata = {
  title: 'チュートリアル',
  description: 'いねさばへの参加方法を解説します。守ってほしいルールから、サーバーへのログイン方法、ログイン後の案内まで初心者向けのガイドです。',
  openGraph: {
    title: 'チュートリアル | いねさば',
    description: 'いねさばへの参加方法と守ってほしいルールを解説します。',
    images: ['/server-icon.png'],
  },
};

export default function TutorialPage() {
  return <TutorialClientPage />;
}
