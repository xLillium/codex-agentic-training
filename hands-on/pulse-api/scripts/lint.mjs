import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return entry.isFile() && /\.m?js$/.test(path) ? [path] : [];
  });
}

const rules = [
  [/\bvar\s+/, 'Utiliser const ou let'],
  [/\beval\s*\(/, 'Appel à eval interdit'],
  [/\bsk-[A-Za-z0-9_-]{10,}/, 'Valeur sensible possible'],
  [/[ \t]+$/, 'Espace final'],
];
let errors = 0;
function report(path, message) {
  errors += 1;
  process.stderr.write(`${path} — ${message}\n`);
}

const files = [...sources('src'), ...sources('tests')];
for (const path of files) {
  const result = spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' });
  if (result.status !== 0) report(path, 'Syntaxe invalide');
  const source = readFileSync(path, 'utf8');
  if (!source.endsWith('\n')) report(path, 'Fin de ligne manquante');
  for (const [index, line] of source.split(/\r?\n/).entries()) {
    for (const [pattern, message] of rules) {
      if (pattern.test(line)) report(path + ':' + (index + 1), message);
    }
    const banner = path === join('src', 'server.js') && /server\.listen\(.*=> console\.log\('PulseAPI /.test(line);
    if (path.startsWith('src') && /console\.log\s*\(/.test(line) && !banner) {
      report(path + ':' + (index + 1), 'Sortie console inattendue');
    }
  }
}
if (errors) process.exitCode = 1;
else process.stdout.write(`Lint OK · ${files.length} fichiers\n`);
