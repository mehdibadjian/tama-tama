import Link from 'next/link';
import { TamaCharacter } from '@/components/TamaCharacter';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-tama-blue flex flex-col items-center justify-center gap-5 p-8 text-center">
      <TamaCharacter size={160} />
      <h1 className="text-2xl font-black text-white">Oops! Tama cannot find this page.</h1>
      <Link href="/" className="bg-tama-pink text-white font-black px-8 py-4 rounded-3xl shadow-xl text-lg">
        🏠 Go home
      </Link>
    </main>
  );
}
