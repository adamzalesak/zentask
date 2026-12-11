// jest-dom adds custom jest matchers for asserting on DOM nodes.
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import '@/i18n/i18n';

// jsdom does not implement scrolling; the router calls it on navigation.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {};
}
