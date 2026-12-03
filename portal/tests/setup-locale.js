// Existing UI tests exercise the Spanish locale explicitly, independent of the test host.
if (typeof window !== 'undefined')
  Object.defineProperty(window.navigator, 'language', {
    get: () => 'es-GT',
    configurable: true,
  });
