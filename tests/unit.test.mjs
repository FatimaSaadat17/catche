import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readStats, recordResult } from '../src/protocol.js';
import { advanceRun, moveCat, newRun, runScore } from '../src/runner.js';
import { offlineQuiz, parseTrivia } from '../src/trivia.js';
import { readWardrobe, selectItem } from '../src/wardrobe.js';
import { nextSpin, PRIZES } from '../src/wheel.js';

test('stored totals tolerate older data and retain the best run', () => {
  assert.deepEqual(readStats({ stars: -4, bestRun: '4' }), { stars: 0, bestRun: 0 });
  assert.deepEqual(recordResult({ stars: 9, bestRun: 88 }, { stars: 5, bestRun: 70 }), { stars: 14, bestRun: 88 });
  assert.deepEqual(recordResult(undefined, { bestRun: 100 }), { stars: 0, bestRun: 100 });
  assert.throws(() => recordResult(undefined, { stars: 101 }), /Invalid game result/);
});

test('wardrobe preserves valid unlocks, migrates a missing wardrobe, and charges once per item', () => {
  const defaults = { owned: ['pip', 'sprout', 'none'], mascot: 'pip', accessory: 'none' };
  assert.deepEqual(readWardrobe(undefined), defaults);
  assert.deepEqual(readWardrobe({ owned: ['cap', 'cap', 'constructor'], mascot: 'cap', accessory: 'cap' }),
    { ...defaults, owned: [...defaults.owned, 'cap'], accessory: 'cap' });
  assert.equal(selectItem(defaults, 'cap', 5), null);
  const first = selectItem(defaults, 'cap', 6);
  assert.equal(first.cost, 6);
  assert.equal(first.wardrobe.accessory, 'cap');
  const free = selectItem(first.wardrobe, 'none', 0);
  assert.equal(free.cost, 0);
  assert.deepEqual(selectItem(free.wardrobe, 'cap', 0), { ...first, cost: 0 });
  assert.throws(() => selectItem(defaults, 'constructor', 100), /Invalid shop item/);
});

test('runner clamps lane movement and stops when a crate hits the cat', () => {
  const run = newRun();
  moveCat(run, 'left');
  moveCat(run, 'left');
  assert.equal(run.lane, 0);
  run.objects = [{ lane: 0, depth: 0.82, pickup: false }];
  advanceRun(run, 0.05);
  assert.equal(run.ended, true);
  const score = runScore(run);
  advanceRun(run, 0.05);
  assert.equal(runScore(run), score);
});

test('runner jump clears a crate and a star is counted once', () => {
  const run = newRun();
  moveCat(run, 'jump');
  advanceRun(run, 0.25);
  run.objects = [
    { lane: 1, depth: 0.82, pickup: false },
    { lane: 1, depth: 0.82, pickup: true },
  ];
  advanceRun(run, 0.05);
  advanceRun(run, 0.05);
  assert.equal(run.ended, false);
  assert.equal(run.stars, 1);
  assert.equal(runScore(run), 18);
});

test('trivia decodes UTF-8 and includes each correct choice exactly once', () => {
  const b64 = (value) => Buffer.from(value).toString('base64');
  const results = Array.from({ length: 5 }, (_, index) => ({
    question: b64(`Where is Café ${index}?`),
    correct_answer: b64('Paris'),
    incorrect_answers: ['London', 'Rome', 'Dubai'].map(b64),
  }));
  const parsed = parseTrivia({ response_code: 0, results }, () => 0);
  assert.equal(parsed.length, 5);
  assert.equal(parsed[0].prompt, 'Where is Café 0?');
  assert.deepEqual(parsed[0].options, ['London', 'Rome', 'Dubai', 'Paris']);
  assert.deepEqual(parseTrivia({ response_code: 5, results }), []);
  assert.deepEqual(parseTrivia({ response_code: 0, results: [...results.slice(1), {}] }), []);
  assert.equal(new Set(offlineQuiz().map((question) => question.prompt)).size, 5);
});

test('each wheel prize lands beneath the pointer after consecutive spins', () => {
  let angle = 0;
  for (const [index, prize] of PRIZES.entries()) {
    const spin = nextSpin(angle, () => (index + 0.5) / PRIZES.length);
    assert.equal(spin.prize, prize);
    assert.ok(spin.angle >= angle + 1440);
    assert.equal((spin.angle + index * (360 / PRIZES.length)) % 360, 0);
    angle = spin.angle;
  }
});
