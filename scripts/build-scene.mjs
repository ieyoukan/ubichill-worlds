import { deepEqual } from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const output = mkdtempSync(join(tmpdir(), 'chillwa-scene-'));
const component = 'chillwa-scene:lakeside';
const type = 'surface:draw';
const registry = 'https://ieyoukan.github.io/ubichill-worlds/mods';
const cli = (args) => execFileSync(process.execPath, ['scripts/ubichill.mjs', ...args], { stdio: 'inherit' });

try {
    cli(['build', '--mods-dir=mods', `--dist-dir=${output}`]);
    const dir = join(output, 'chillwa-scene');
    const { version } = JSON.parse(readFileSync(join(dir, 'mod.json'), 'utf8'));
    const manifestPath = join(dir, `v${version}`, 'manifest.json');
    const lockPath = join(dir, `v${version}`, 'lock.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const lock = JSON.parse(readFileSync(lockPath, 'utf8'));

    // CLI の仮判定が Three.js の .update() をワールドの書き込みと見なす。
    // 背景に必要な描画権限だけを署名する。ほかの権限が見つかったらここで止める。
    const caps = (entry) => entry.components[component].capabilities.filter((cap) => cap !== 'scene:update');
    deepEqual(caps(manifest), [type], '背景に予期しない権限があります');
    deepEqual(caps(lock), [type], '背景の lock に予期しない権限があります');
    manifest.components[component].capabilities = [type];
    lock.components[component].capabilities = [type];
    const normalizedManifest = JSON.stringify(manifest, null, 2);
    lock.manifestIntegrity = `sha256-${createHash('sha256').update(normalizedManifest).digest('base64')}`;
    lock.baseUrl = registry;
    writeFileSync(manifestPath, normalizedManifest);
    writeFileSync(lockPath, JSON.stringify(lock, null, 2));

    cli(['verify', `--dist-dir=${output}`]);
    cpSync(output, 'dist/mods', { recursive: true });
} finally {
    rmSync(output, { recursive: true, force: true });
}
