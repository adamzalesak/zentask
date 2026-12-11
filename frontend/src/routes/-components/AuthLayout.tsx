import type {ReactNode} from 'react';
import {Logo} from '@/components/Logo';
import {Card} from '@/components/ui/card';

/** Guest screens: centered logo above a card (prototype `.center`). */
export function AuthLayout({children, footer}: {children: ReactNode; footer: ReactNode}) {
  return (
    <main className="page-container">
      <div className="mx-auto mt-10 max-w-[440px]">
        <div className="mb-6 flex justify-center">
          <Logo className="h-8" />
        </div>
        <Card>
          {children}
          <p className="mt-4 text-center text-small text-text-secondary">{footer}</p>
        </Card>
      </div>
    </main>
  );
}
