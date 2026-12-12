/** scripts/build.ts — pack the Vite client into a single page that works from file://. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
if (
  !html.includes('<script type="module">') ||
  !html.includes('<style>') ||
  html.includes('./assets/')
)
  throw new Error('The page still depends on external assets. Check the emitted HTML tags.');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log(`dist/index.html · ${Buffer.byteLength(html)} bytes`);
