// jest-dom adds custom jest matchers for asserting on DOM nodes.
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import '@/i18n/i18n';

// jsdom does not implement scrolling; the router calls it on navigation.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}

// jsdom lacks PointerEvent, which Base UI dispatches for clicks.
if (typeof window !== 'undefined' && !('PointerEvent' in window)) {
  class PointerEventPolyfill extends MouseEvent {
    readonly pointerId: number;
    readonly pointerType: string;

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.pointerType = init.pointerType ?? 'mouse';
    }
  }
  Object.assign(window, {PointerEvent: PointerEventPolyfill});
}

// jsdom has no crypto.randomUUID (the browser has it in secure contexts, incl. localhost).
if (!globalThis.crypto.randomUUID) {
  const {randomUUID} = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  Object.defineProperty(globalThis.crypto, 'randomUUID', {value: randomUUID});
}
