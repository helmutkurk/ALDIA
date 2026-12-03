export function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : '';
  } catch {
    return '';
  }
}

export function readConfig(env = import.meta.env) {
  const email = (env.VITE_CONTACT_EMAIL || '').trim();
  return {
    android: safeWebUrl(env.VITE_APP_ANDROID_URL),
    ios: safeWebUrl(env.VITE_APP_IOS_URL),
    portal: safeWebUrl(env.VITE_PORTAL_URL),
    email: /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email) ? email : '',
  };
}
