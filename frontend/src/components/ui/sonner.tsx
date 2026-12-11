import type {CSSProperties} from 'react';
import {Toaster as Sonner, type ToasterProps} from 'sonner';

/** App-wide toasts (failed optimistic mutations surface here). */
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-center"
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--border-radius': 'var(--radius)',
        } as CSSProperties
      }
      toastOptions={{classNames: {error: 'text-text-danger!'}}}
      {...props}
    />
  );
}

export {Toaster};
