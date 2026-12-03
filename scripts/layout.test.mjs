import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import { controls, penTrayLeft, penTrayRight, playlist, screen, search, stage } from '../mods/chillwa-scene/src/layout.ts';

const world = parse(readFileSync('worlds/chillwa.yaml', 'utf8')).spec;
const modLock = JSON.parse(readFileSync('worlds/chillwa.lock.json', 'utf8'));
const entities = new Map(world.initialEntities.map((entity) => [entity.id, entity]));

function geometry({ x, y, w, h }) {
    return { x, y, w, h };
}

test('動画と操作面が Three.js の木枠の位置に収まる', () => {
    const player = entities.get('video-player');
    assert.equal(player.transform.x, 0);
    assert.equal(player.transform.y, 0);

    const parts = new Map(player.children.map((entity) => [entity.id, entity.transform]));
    assert.deepEqual(geometry(parts.get('video-player-screen')), screen);
    assert.deepEqual(geometry(parts.get('video-player-controls')), controls);
    assert.deepEqual(geometry(parts.get('playlist')), playlist);
    assert.deepEqual(geometry(parts.get('search')), search);
    assert.equal(screen.w * 9, screen.h * 16);
});

test('描画の下に同じ範囲の静止画があり、背景 mod は描画権限だけを持つ', () => {
    const still = entities.get('lakeside-still');
    const live = entities.get('lakeside');
    assert.deepEqual(world.environment.worldSize, stage);
    assert.deepEqual(geometry(still.transform), { x: 0, y: 0, w: stage.width, h: stage.height });
    assert.deepEqual(geometry(live.transform), geometry(still.transform));
    assert.ok(still.transform.z < live.transform.z);
    assert.ok(live.transform.z < entities.get('video-player').transform.z);
    assert.deepEqual(modLock.mods['chillwa-scene'].components['chillwa-scene:lakeside'].capabilities, ['surface:draw']);
});

test('2 つのペン置き場は机にそろい、ペンと同じワールド座標を使う', () => {
    for (const [id, expected] of [['pentray', penTrayLeft], ['pentray2', penTrayRight]]) {
        const tray = entities.get(id);
        assert.deepEqual(geometry(tray.transform), expected);
        assert.equal(tray.components[0].data.look, 'blend');
        assert.equal(tray.components[0].overlay, undefined);
        assert.ok(tray.children.every((child) => child.components[0].overlay === undefined));
    }
});
