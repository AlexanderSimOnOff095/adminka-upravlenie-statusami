import { buildSync } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { outputFiles } = buildSync({
  absWorkingDir: root,
  entryPoints: ['frontend/src/main.jsx'],
  alias: { react: './frontend/src/react-global.js' },
  bundle: true, minify: true, format: 'iife', target: 'es2020', write: false,
});
const bundle = outputFiles[0].text;

const read = (file) => readFileSync(resolve(root, file), 'utf8');
const vendor = 'frontend/vendor/';
const css = read('frontend/src/styles.css').replace(/url\(\.\.\/vendor\/([\w-]+\.woff2)\)/g, (_, file) => {
  const data = readFileSync(resolve(root, vendor, file)).toString('base64');
  return 'url(data:font/woff2;base64,' + data + ')';
});
const scripts = ['react.production.min.js', 'react-dom.production.min.js']
  .map(file => read(vendor + file)).concat(bundle)
  .map(script => '<script>' + script.replace(/<\/script/gi, '<\\/script') + '</script>');
const notices = ['REACT-LICENSE.txt', 'INTER-LICENSE.txt'].map(file => read(vendor + file)).join('\n\n');
const page = [
  '<!doctype html>', '<html lang="ru"><head>', '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>Управление статусами и состояниями · Личный кабинет</title>',
  '<link rel="icon" href="data:,">', '<style>' + css + '</style></head>',
  '<body><div id="root"></div><noscript>Для интерактивного макета включите JavaScript в браузере.</noscript>',
  '<script type="text/plain" id="software-notices">' + notices + '</script>',
  ...scripts, '</body></html>', '',
].join('\n');
writeFileSync(resolve(root, 'prototype.html'), page);
console.log('Готово: prototype.html');
