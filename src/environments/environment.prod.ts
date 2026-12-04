const apiUrl = (() => {
  if (typeof window === 'undefined') return '/api';
  const override = window.localStorage.getItem('opengym_api_url');
  if (override) return override.replace(/\/$/, '');
  const { protocol, hostname, port } = window.location;
  if (port === '4200' || port === '8100') {
    return `${protocol}//${hostname}:3000/api`;
  }
  return `${protocol}//${hostname}${port ? `:${port}` : ''}/api`;
})();

export const environment = {
  production: true,
  apiUrl,
};
