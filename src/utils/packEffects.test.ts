import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePeelMetrics,
  getCardEruptionVectors,
  getHighestRarity,
  getRarityFXProfile,
  hasHighRarityPull,
} from './packEffects';
import { SkillCardData } from '../types';

const makeCard = (
  id: string,
  rarity: SkillCardData['rarity']
): SkillCardData => ({
  id,
  name: `Card ${id}`,
  effect: '+5 DMG',
  type: 'attack',
  rarity,
});

test('getHighestRarity selects the strongest rarity tier across pulled cards', () => {
  assert.equal(
    getHighestRarity([
      makeCard('1', 'Common'),
      makeCard('2', 'Epic'),
      makeCard('3', 'Rare'),
    ]),
    'Epic'
  );
  assert.equal(
    getHighestRarity([
      makeCard('1', 'Rare'),
      makeCard('2', 'Mythic'),
      makeCard('3', 'Common'),
    ]),
    'Mythic'
  );
  assert.equal(getHighestRarity([]), 'Rare');
});

test('hasHighRarityPull identifies Epic and Mythic packs', () => {
  assert.equal(hasHighRarityPull([makeCard('1', 'Common'), makeCard('2', 'Rare')]), false);
  assert.equal(hasHighRarityPull([makeCard('1', 'Common'), makeCard('2', 'Epic')]), true);
  assert.equal(hasHighRarityPull([makeCard('1', 'Mythic')]), true);
});

test('getRarityFXProfile escalates particle budget and ray opacity with rarity', () => {
  const common = getRarityFXProfile('Common');
  const rare = getRarityFXProfile('Rare');
  const epic = getRarityFXProfile('Epic');
  const mythic = getRarityFXProfile('Mythic');

  assert.ok(common.particleCount < rare.particleCount);
  assert.ok(rare.particleCount < epic.particleCount);
  assert.ok(epic.particleCount < mythic.particleCount);
  assert.ok(mythic.rayOpacity > common.rayOpacity);
});

test('getCardEruptionVectors produces symmetric fan arc with elevated center card', () => {
  const left = getCardEruptionVectors(0, 3);
  const center = getCardEruptionVectors(1, 3);
  const right = getCardEruptionVectors(2, 3);

  assert.equal(left.originX, -right.originX);
  assert.equal(left.finalRotate, -right.finalRotate);
  assert.equal(center.finalRotate, 0);
  assert.ok(center.finalScale > left.finalScale);
  assert.ok(center.finalY < left.finalY);
  assert.ok(left.delay < center.delay && center.delay < right.delay);
});

test('computePeelMetrics clamps progress and triggers peel threshold at 0.42', () => {
  const start = computePeelMetrics(-0.5);
  assert.equal(start.progress, 0);
  assert.equal(start.isTriggered, false);
  assert.equal(start.flapCurlAngle, 0);

  const mid = computePeelMetrics(0.45);
  assert.equal(mid.isTriggered, true);
  assert.ok(mid.flapCurlAngle < 0);
  assert.ok(mid.mouthOpenRatio > 0.5);

  const full = computePeelMetrics(1.8);
  assert.equal(full.progress, 1);
  assert.equal(full.mouthOpenRatio, 1);
  assert.equal(full.seamGlow, 1);
});
