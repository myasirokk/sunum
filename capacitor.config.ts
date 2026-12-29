import type { CapacitorConfig } from "@capacitor/cli";

// Set your permanent reverse-domain identifier before adding native platforms.
// CAP_SERVER_URL is for a trusted HTTPS preview only. Unset before store sync.
const preview = process.env.CAP_SERVER_URL?.trim();
if (preview) {
  const url = new URL(preview);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw Error("CAP_SERVER_URL must be a trusted HTTPS origin.");
  if (process.env.NODE_ENV === "production")
    throw Error("Unset CAP_SERVER_URL for release.");
}
const config: CapacitorConfig = {
  appId: "com.example.aipresentationstudio",
  appName: "AI Presentation Studio",
  webDir: "www",
  server: {
    hostname: "localhost",
    androidScheme: "https",
    iosScheme: "capacitor",
    cleartext: false,
    ...(preview ? { url: new URL(preview).origin } : {}),
  },
};
export default config;
