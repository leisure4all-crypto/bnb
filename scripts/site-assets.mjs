import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, watch } from 'node:fs';
import { join } from 'node:path';

const files = ['index.html', 'menu.html', 'favicon.svg'];
const dirs = ['css', 'js', 'images'];
const isAsset = (name) => !name.startsWith('.');
mkdirSync('dist', { recursive: true });
for (const name of [...files, ...dirs]) {
  cpSync(name, join('dist', name), { recursive: true, filter: (path) => path.split('/').every(isAsset) });
}

if (process.argv.includes('--watch')) {
  const sync = (name) => {
    const target = join('dist', name);
    if (existsSync(name)) cpSync(name, target, { recursive: true });
    else rmSync(target, { force: true });
  };
  const watchers = [watch('.', (_event, name) => { if (files.includes(name)) sync(name); })];
  for (const dir of dirs) {
    watchers.push(watch(dir, (_event, name) => { if (name && isAsset(name)) sync(join(dir, name)); }));
  }
  const args = ['d1', 'execute', 'DB', '--local', '--file', 'schema.sql'];
  const init = spawn('wrangler', args, { stdio: 'inherit' });
  init.on('exit', (code) => {
    if (code !== 0) process.exit(code ?? 1);
    const dev = spawn('wrangler', ['dev', '--ip', '0.0.0.0', '--port', '5173'], {
      stdio: 'inherit', env: { ...process.env, X_LOCAL_EXPLORER: 'false' },
    });
    for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => dev.kill(signal));
    dev.on('exit', (status) => {
      for (const watcher of watchers) watcher.close();
      process.exit(status ?? 0);
    });
  });
}
