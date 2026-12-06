// 008 (S001): el modo servidor existe en el puerto de IA y no rompe la forma del puerto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AI_MODES, isAiPort } from '../../src/application/ports.js';
import { createDemoAiAdapter } from '../../src/adapters/ai/demo-ai-adapter.js';

test('AI_MODES incluye el modo servidor y el puerto lo acepta', () => {
  assert.equal(AI_MODES.SERVER, 'server');
  assert.ok(isAiPort({ ...createDemoAiAdapter(), mode: AI_MODES.SERVER }));
  assert.equal(isAiPort({ ...createDemoAiAdapter(), mode: 'otro' }), false);
});
