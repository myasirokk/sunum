// Only the bundled Capacitor client receives this public HTTPS origin.
export function apiUrl(path: "/api/agent" | "/api/upload") {
  const origin = document.querySelector<HTMLMetaElement>(
    'meta[name="studio-api"]',
  )?.content;
  return origin ? new URL(path, origin).href : path;
}
