// Keep the policy aligned with nginx.conf. Leaflet needs inline styles and tiles;
// the sole inline theme bootstrap is pinned by its hash, never unsafe-inline.
export const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'none'; script-src 'self' 'sha256-8KETfU/CffsFLvkqRm/bt+884gYBtEpBzAmBpizHyvI='; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://tile.openstreetmap.org; connect-src 'self' https://nominatim.openstreetmap.org; font-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
