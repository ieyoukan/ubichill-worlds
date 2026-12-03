import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const cli = resolve(process.env.UBICHILL_SOURCE ?? '../ubichill', 'packages/cli/src/index.ts');
if (!existsSync(cli)) {
    throw new Error('Ubichill 本体の作業ツリーを UBICHILL_SOURCE に指定してください。');
}
const { error, status } = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { stdio: 'inherit' });
if (error) throw error;
process.exitCode = status ?? 1;
