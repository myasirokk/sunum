// Bundle just the editor. Server routes and secrets remain in Next.js.
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const origin = process.env.MOBILE_API_ORIGIN || process.env.CAP_SERVER_URL;
if (!origin) throw Error("Set MOBILE_API_ORIGIN to your Next.js HTTPS origin.");
const url = new URL(origin);
if (
  url.protocol !== "https:" ||
  url.username ||
  url.password ||
  url.search ||
  url.hash ||
  url.pathname !== "/"
)
  throw Error(
    "Expected an HTTPS origin without credentials, paths or query parameters.",
  );
await mkdir("www", { recursive: true });
await build({
  entryPoints: ["mobile/main.tsx"],
  outdir: "www",
  minify: true,
  platform: "browser",
  target: "es2022",
  bundle: true,
  format: "esm",
  splitting: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const from = "src/app/globals.css";
const css = await postcss([tailwind({ optimize: true })]).process(
  await readFile(from, "utf8"),
  { from },
);
await writeFile("www/main.css", css.css);
await writeFile(
  "www/index.html",
  `<!doctype html>
<html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="studio-api" content="${url.origin}">
<title>AI Presentation Studio</title><link rel="stylesheet" href="./main.css"></head>
<body><div id="root"></div><script type="module" src="./main.js"></script></body></html>`,
);
