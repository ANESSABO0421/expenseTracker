// Three.js's CommonJS build calls process.emitWarning, which React Native lacks.
const p: any = (globalThis as any).process ?? ((globalThis as any).process = {});
if (typeof p.emitWarning !== 'function') p.emitWarning = () => {};

// Hermes has no FinalizationRegistry; Three.js only uses it to free GPU memory early.
if (typeof (globalThis as any).FinalizationRegistry === 'undefined') {
  (globalThis as any).FinalizationRegistry = class { register() {} unregister() {} };
}
