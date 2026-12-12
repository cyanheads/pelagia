/** scripts/build.ts — pack the Vite client into a single page that works from file://. */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const [result, license] = await Promise.all([
  build({
    base: './',
    build: { write: false, modulePreload: false, assetsInlineLimit: () => true },
  }),
  readFile('node_modules/@fontsource/cormorant-garamond/LICENSE', 'utf8'),
]);
const files = Array.isArray(result) ? result : [result];
const assets = new Map<string, string>();
for (const file of files) {
  if (!('output' in file)) throw new Error('The standalone build requires a completed bundle.');
  for (const part of file.output) {
    if (part.type === 'chunk') {
      if (part.imports.length || part.dynamicImports.length)
        throw new Error('The client must be a single module.');
      assets.set(part.fileName, part.code);
    } else {
      assets.set(
        part.fileName,
        Buffer.from(part.source).toString(part.fileName.endsWith('.svg') ? 'base64' : 'utf8'),
      );
    }
  }
}
function asset(path: string) {
  const value = assets.get(path);
  if (value === undefined) throw new Error(`Missing build asset ${path}.`);
  return value;
}
const html = asset('index.html')
  .replace(
    /<script[^>]* src="\.\/([^"]+\.js)"[^>]*><\/script>/,
    (_, path) => `<script type="module">${asset(path)}</script>`,
  )
  .replace(
    /<link[^>]* href="\.\/([^"]+\.css)"[^>]*>/,
    (_, path) => `<style>/*! ${license} */\n${asset(path)}</style>`,
  )
  .replaceAll(
    /\.\/(assets\/[^"]+\.svg)"/g,
    (_, path) => `data:image/svg+xml;base64,${asset(path)}"`,
  );
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!script || !style || html.includes('./assets/'))
  throw new Error('The page still depends on external assets. Check the emitted HTML tags.');

// Hash the final inline text, including the embedded font license and HTML newline normalization.
function hash(text: string) {
  return createHash('sha256').update(text.replaceAll(/\r\n?/g, '\n')).digest('base64');
}
// Keep the HTML byte-for-byte intact. CDN-injected scripts would violate the policy below.
const headers = `/*
  Cache-Control: public, max-age=0, must-revalidate, no-transform
  Content-Security-Policy: default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(style)}'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
`;

// Wrangler uploads the entire directory. Refuse stray files without deleting anyone's work.
await mkdir('dist', { recursive: true });
for (const file of await readdir('dist', { withFileTypes: true })) {
  if (!file.isFile() || !['index.html', '_headers', 'moonveil.jpg'].includes(file.name)) {
    throw new Error(
      `Unexpected dist/${file.name}. Move it out of the upload directory and rebuild.`,
    );
  }
}
await Promise.all([
  writeFile('dist/index.html', html),
  writeFile('dist/_headers', headers),
  copyFile('moonveil.jpg', 'dist/moonveil.jpg'),
]);
console.log(`dist/index.html · ${Buffer.byteLength(html)} bytes`);
