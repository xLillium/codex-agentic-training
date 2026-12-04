import { spawnSync } from 'node:child_process';

export function runNpm(script, cwd) {
  if (!['test', 'lint'].includes(script)) throw new Error('Script inconnu');
  const args = script === 'test' ? ['test'] : ['run', 'lint'];
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? 'cmd.exe' : 'npm', windows ? ['/d', '/c', 'npm.cmd', ...args] : args,
    { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Échec de npm ' + args.join(' '));
}
