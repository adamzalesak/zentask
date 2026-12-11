import {createFileRoute} from '@tanstack/react-router';
import {Logo} from '@/components/Logo';

// Temporary placeholder; replaced by the authenticated layout in plan 02.
export const Route = createFileRoute('/')({
  component: Home,
});

function Home() {
  return (
    <main className="page-container py-6">
      <Logo />
    </main>
  );
}
