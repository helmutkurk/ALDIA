import { vi } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia = vi.fn(() => ({
  matches: false,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}));
window.scrollTo = vi.fn();
window.HTMLElement.prototype.scrollIntoView = vi.fn();
vi.stubGlobal('requestAnimationFrame', (callback) => {
  callback();
  return 1;
});
vi.stubGlobal('cancelAnimationFrame', vi.fn());
