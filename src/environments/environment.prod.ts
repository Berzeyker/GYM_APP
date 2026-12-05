// Dev machine LAN address used by native (Capacitor) builds during demos.
// Override at runtime with localStorage key `opengym_api_url` if needed.
const DEBUG_API_HOST = '192.168.100.11:3000';

const apiUrl = (() => {
  if (typeof window === 'undefined') return '/api';
  const override = window.localStorage.getItem('opengym_api_url');
  if (override) return override.replace(/\/$/, '');
  const { protocol, hostname, port } = window.location;
  if (port === '4200' || port === '8100') {
    return `${protocol}//${hostname}:3000/api`;
  }
  // Capacitor WebView serves the app from http://localhost, which on a phone
  // points to the phone itself. Route native traffic to the dev machine.
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `http://${DEBUG_API_HOST}/api`;
  }
  return `${protocol}//${hostname}${port ? `:${port}` : ''}/api`;
})();

export const environment = {
  production: true,
  apiUrl,
};
