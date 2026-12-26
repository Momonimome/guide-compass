// npm run size — weighs the built files against the budgets in budgets.json. CI runs it too.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import budgets from './budgets.json' with { type: 'json' };

const files = readdirSync('dist/assets');
const read = (path) => readFileSync(`dist/${path}`);
const scripts = files.filter((file) => file.endsWith('.js'));
const named = (...names) => scripts.filter((file) => names.some((n) => file.startsWith(`${n}-`)));

const in3D = named('three', 'experience', 'poses');
const elsewhere = named('notfound', 'poster', 'still');
const still = new Set(named('main', 'still').flatMap(withImports));
const page404 = scripts.filter((file) => read('404.html').includes(file));

const parts = {
  'html and css': ['index.html', ...files.filter((f) => /^main-.*\.css$/.test(f)).map(asset)],
  'still layout javascript': [...still].map(asset),
  'javascript before the 3D': scripts
    .filter((file) => !in3D.includes(file) && !elsewhere.includes(file))
    .map(asset),
  'the 3D': in3D.map(asset),
  '404 page javascript': page404.map(asset),
};

function asset(file) {
  return `assets/${file}`;
}

/** A script and all that it imports at once. What it may load later is left out. */
function withImports(file) {
  const imports = read(asset(file))
    .toString()
    .matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g);
  return [file, ...[...imports].flatMap(([, imported]) => withImports(imported))];
}

let isOver = false;
for (const [part, budget] of Object.entries(budgets.gzipKB)) {
  const bytes = parts[part].reduce((sum, path) => sum + gzipSync(read(path)).length, 0);
  // An empty part means a file was renamed, and this script is measuring nothing.
  const passes = bytes > 0 && bytes <= budget * 1024;
  isOver ||= !passes;
  const size = `${(bytes / 1024).toFixed(1)} KB of ${budget} KB`;
  console.log(`${passes ? 'pass' : 'OVER'}  ${part.padEnd(26)} ${size}`);
}
process.exitCode = isOver ? 1 : 0;
