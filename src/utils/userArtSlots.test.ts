import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KNIGHT_ART_PATH,
  NEBULA_BG_PATH,
  resolveUserUploadedCharacterArt,
  USER_IMAGE_ASSET_MANIFEST,
} from './userArtSlots';
import { STARTER_CHARACTER_ID } from '../data/characters';

test('resolveUserUploadedCharacterArt maps Abyssal Knight to /images/knight-art.jpg and preserves custom uploads', () => {
  const starter = resolveUserUploadedCharacterArt({
    id: STARTER_CHARACTER_ID,
  });
  assert.equal(starter.customUrl, null);
  assert.equal(starter.localPublicPath, KNIGHT_ART_PATH);

  const custom = resolveUserUploadedCharacterArt({
    id: 'custom-1',
    imageUrl: 'data:image/jpeg;base64,abc',
  });
  assert.equal(custom.customUrl, 'data:image/jpeg;base64,abc');
  assert.equal(custom.localPublicPath, null);
});

test('USER_IMAGE_ASSET_MANIFEST specifies exact filenames, aspect ratios, and public/images paths', () => {
  assert.equal(NEBULA_BG_PATH, '/images/nebula-bg.jpg');
  const bg = USER_IMAGE_ASSET_MANIFEST.find((a) => a.fileName === 'nebula-bg.jpg');
  const knight = USER_IMAGE_ASSET_MANIFEST.find((a) => a.fileName === 'knight-art.jpg');
  assert.ok(bg && bg.aspectRatio.includes('9:16'));
  assert.ok(knight && knight.aspectRatio.includes('1:1'));
});
