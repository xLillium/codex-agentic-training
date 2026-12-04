import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { runNpm } from '../pulse-api/scripts/run-npm.mjs';

const solutions = dirname(fileURLToPath(import.meta.url));
const starter = resolve(solutions, '../pulse-api');
const temp = await mkdtemp(join(tmpdir(), 'pulse-kata-'));
try {
  await cp(starter, temp, {
    recursive: true,
    filter: path => !/^(?:\.env.*|\.git|node_modules)$/i.test(basename(path)),
  });
  const overlays = [
    ['AGENTS.gold.md', 'AGENTS.md'],
    ['security-audit-SKILL.md', '.agents/skills/security-audit/SKILL.md'],
    ['mission1-audit.gold.md', 'notes/mission1-audit.md'],
    ['patches/src', 'src'],
    ['patches/tests', 'tests'],
  ];
  for (const [source, target] of overlays) {
    const dest = join(temp, target);
    await mkdir(dirname(dest), { recursive: true });
    await cp(join(solutions, source), dest, { recursive: true });
  }
  runNpm('test', temp);
  runNpm('lint', temp);
  const result = spawnSync(process.execPath, ['scripts/check-mission.mjs', 'all'], { cwd: temp, stdio: 'inherit' });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, 'Les cinq missions doivent réussir.');
} finally {
  await rm(temp, { recursive: true, force: true, maxRetries: 3 });
}
process.stdout.write('ALL SOLUTIONS VERIFIED\n');
