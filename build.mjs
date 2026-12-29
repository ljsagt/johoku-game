// Produce a single offline HTML file. index.html remains the manifest for script order.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = name => new URL(name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const hashes = [];
const bundle = read('index.html')
  .replace('<link rel="stylesheet" href="game.css">', () => '<style>\n' + read('game.css') + '</style>')
  .replace('src="crest.png"', () => 'src="data:image/png;base64,' + readFileSync(file('crest.png')).toString('base64') + '"')
  .replace(/"(art\/[\w-]+\.webp)"/g, (_, name) => '"data:image/webp;base64,' + readFileSync(file(name)).toString('base64') + '"')
  .replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_, name) => {
    const source = read(name);
    if (/<\/script/i.test(source)) throw new Error('Unescaped script end tag in ' + name);
    const script = ('\n// ' + name + '\n' + source).replace(/\r\n?/g, '\n');
    hashes.push("'sha256-" + createHash('sha256').update(script).digest('base64') + "'");
    return '<script>' + script + '</script>';
  });
const html = bundle.replace('</head>', '  <meta http-equiv="Content-Security-Policy" content="script-src ' + hashes.join(' ') + '">\n</head>');
if (/<script src=|<link rel="stylesheet"|url\("art\/|<img [^>]*src="(?!data:)/.test(html)) throw new Error('A local file was not embedded');
writeFileSync(file('johoku-game.html'), html);
console.log('johoku-game.html • ' + Buffer.byteLength(html) + ' bytes');
