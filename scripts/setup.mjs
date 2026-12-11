import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const folder of ['backend', 'frontend']) {
  const dir = path.join(rootDir, folder);
  const envExample = path.join(dir, '.env.example');
  const envFile = path.join(dir, '.env');

  if (fs.existsSync(envExample) && !fs.existsSync(envFile)) {
    fs.copyFileSync(envExample, envFile);
    console.log(`Created ${folder}/.env from .env.example`);
  }

  console.log(`Installing dependencies in ${folder}...`);
  execSync('npm install', { cwd: dir, stdio: 'inherit' });
}

console.log('\nSetup complete! Run `npm run dev` from the root folder to start both servers.');
