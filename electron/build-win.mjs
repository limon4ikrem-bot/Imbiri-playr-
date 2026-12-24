import {spawnSync} from 'node:child_process';

function run(cmd, args, env = {}) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {...process.env, ...env},
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('1/2 Сборка интерфейса Imbiri...');
run('npx', ['vite', 'build'], {ELECTRON: 'true'});

console.log('2/2 Упаковка в Windows .exe (установщик + portable)...');
run('npx', ['electron-builder', '--win', '--config', 'electron-builder.json']);

console.log('\nГотово! Файлы лежат в папке release/');
