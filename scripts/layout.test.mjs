import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'yaml';
import { controls, panorama, penTrayLeft, penTrayRight, playlist, screen, search, stageOrigin } from '../mods/chillwa-scene/src/layout.ts';

const world = parse(readFileSync('worlds/chillwa.yaml', 'utf8')).spec;
const modLock = JSON.parse(readFileSync('worlds/chillwa.lock.json', 'utf8'));
const entities = new Map(world.initialEntities.map((entity) => [entity.id, entity]));

function geometry({ x, y, w, h }) {
    return { x, y, w, h };
}

test('動画と操作面が Three.js の木枠の位置に収まる', () => {
    const player = entities.get('video-player');
    assert.equal(player.transform.x, stageOrigin.x);
    assert.equal(player.transform.y, stageOrigin.y);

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
    assert.deepEqual(world.environment.worldSize, panorama);
    assert.deepEqual(geometry(still.transform), { x: 0, y: 0, w: panorama.width, h: panorama.height });
    assert.deepEqual(geometry(live.transform), geometry(still.transform));
    assert.ok(still.transform.z < live.transform.z);
    assert.ok(live.transform.z < entities.get('video-player').transform.z);
    assert.deepEqual(modLock.mods['chillwa-scene'].components['chillwa-scene:lakeside'].capabilities, ['surface:draw']);
});

test('2 つのペン置き場は机にそろい、ペンと同じワールド座標を使う', () => {
    for (const [id, expected] of [['pentray', penTrayLeft], ['pentray2', penTrayRight]]) {
        const tray = entities.get(id);
        assert.deepEqual(geometry(tray.transform), {
            ...expected,
            x: expected.x + stageOrigin.x,
            y: expected.y + stageOrigin.y,
        });
        assert.equal(tray.components[0].data.look, 'blend');
        assert.equal(tray.components[0].overlay, undefined);
        assert.ok(tray.children.every((child) => child.components[0].overlay === undefined));
    }
});

test('机には 8 色のペンと消しゴムがあり、トレイの端に戻せる幅がある', () => {
    const trays = ['pentray', 'pentray2'].map((id) => entities.get(id));
    const pens = trays.flatMap((tray) => tray.children.map((entity) => entity.components[0].data));
    assert.equal(pens.filter((item) => item.eraser === true).length, 1);
    const colors = pens.filter((item) => item.eraser !== true).map((item) => item.color);
    assert.equal(colors.length, 8);
    assert.equal(new Set(colors).size, 8);
    assert.ok(colors.every((color) => /^#[\da-f]{6}$/i.test(color)));

    for (const { transform, children } of trays) {
        const slots = children.map((child) => child.transform).sort((a, b) => a.x - b.x);
        for (const [i, slot] of slots.entries()) {
            assert.ok(slot.x >= (slots[i - 1]?.x ?? 0) + (slots[i - 1]?.w ?? 0));
            assert.ok(slot.y >= 0 && slot.y + slot.h <= transform.h);
        }
        const last = slots.at(-1);
        assert.ok(transform.w - last.x - last.w >= last.w);
    }
});
