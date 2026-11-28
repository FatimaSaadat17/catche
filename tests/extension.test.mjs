import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { TRIVIA_URL } from '../src/protocol.js';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const fixture = '<!doctype html><title>Chat fixture</title><main><textarea aria-label="Message"></textarea><div id="controls"></div></main>';
const providers = [
  { origin: 'https://chatgpt.com', name: 'ChatGPT', stop: { 'data-testid': 'stop-button' } },
  { origin: 'https://claude.ai', name: 'Claude', stop: { 'aria-label': 'Stop response' } },
  { origin: 'https://gemini.google.com', name: 'Gemini', stop: { class: 'stop-button' } },
];

let profile;
let context;
let worker;

function launch(profileDirectory) {
  return chromium.launchPersistentContext(profileDirectory, {
    channel: 'chromium',
    headless: true,
    reducedMotion: 'reduce',
    args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
  });
}

before(async () => {
  profile = await mkdtemp(join(tmpdir(), 'catche-test-'));
  context = await launch(profile);
  worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', { timeout: 10000 });
});

after(async () => {
  try {
    await context?.close();
  } finally {
    if (profile) await rm(profile, { recursive: true, force: true });
  }
});

async function openFixture(provider, viewport) {
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  if (viewport) await page.setViewportSize(viewport);
  await page.route(`${provider.origin}/**`, (route) => route.fulfill({
    contentType: 'text/html',
    headers: { 'content-security-policy': "default-src 'none'" },
    body: fixture,
  }));
  await page.goto(`${provider.origin}/`);
  await page.locator('catche-arcade').waitFor();
  await exposeShadowForTesting(page);
  return page;
}

// Chrome DevTools can inspect the closed shadow root without changing the production extension.
async function exposeShadowForTesting(page) {
  const cdp = await page.context().newCDPSession(page);
  const worlds = [];
  cdp.on('Runtime.executionContextCreated', ({ context: world }) => worlds.push(world));
  await cdp.send('Runtime.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: 'catche-arcade' });
  const { node } = await cdp.send('DOM.describeNode', { nodeId, pierce: true });
  const main = worlds.find((world) => world.auxData?.isDefault);
  const utility = worlds.find((world) => world.name.includes('playwright') && world.auxData?.frameId === main.auxData.frameId);
  assert.ok(utility, 'Playwright utility world was initialized');
  for (const world of [main, utility]) {
    const { object } = await cdp.send('DOM.resolveNode', {
      backendNodeId: node.shadowRoots[0].backendNodeId,
      executionContextId: world.id,
    });
    await cdp.send('Runtime.callFunctionOn', {
      objectId: object.objectId,
      functionDeclaration: "function () { const root = this; Object.defineProperty(root.host, 'shadowRoot', { get: () => root }); }",
    });
  }
  await cdp.detach();
}

function gameLauncher(page) {
  return page.getByRole('button', { name: /^Open Catche arcade/ });
}

async function showStop(page, attributes) {
  await page.evaluate((stopAttributes) => {
    const stop = document.createElement('button');
    stop.textContent = 'Stop';
    for (const [attribute, value] of Object.entries(stopAttributes)) stop.setAttribute(attribute, value);
    document.querySelector('#controls').append(stop);
  }, attributes);
}

async function withPage(provider, run, viewport) {
  const page = await openFixture(provider, viewport);
  try {
    await run(page);
  } finally {
    await page.close();
  }
}

for (const provider of providers) {
  test(`${provider.name} shows replying and ready states without touching the composer`, async () => {
    await withPage(provider, async (page) => {
      const composer = page.getByRole('textbox', { name: 'Message' });
      await composer.fill('A draft prompt');
      await showStop(page, provider.stop);
      await page.getByRole('button', { name: `Open Catche arcade · ${provider.name} is replying…` }).click();
      await page.getByText(`${provider.name} is replying…`, { exact: true }).waitFor();
      await page.evaluate(() => document.querySelector('#controls button').setAttribute('hidden', ''));
      await page.getByText(`${provider.name} finished replying`, { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Back to chat' }).click();
      assert.equal(await composer.inputValue(), 'A draft prompt');
      assert.equal(await composer.evaluate((field) => document.activeElement === field), true);
    });
  });
}

test('opt-in auto-opening keeps focus in the composer', async () => {
  await worker.evaluate(() => chrome.storage.local.set({ catcheAutoOpen: true }));
  try {
    await withPage(providers[0], async (page) => {
      await page.getByRole('textbox').focus();
      await showStop(page, providers[0].stop);
      await page.getByRole('dialog', { name: 'Catche arcade' }).waitFor();
      assert.equal(await page.getByRole('textbox').evaluate((field) => document.activeElement === field), true);
    });
  } finally {
    await worker.evaluate(() => chrome.storage.local.remove('catcheAutoOpen'));
  }
});

test('Cat Dash starts, handles arrow keys and pauses when closed at a small viewport', async () => {
  await withPage(providers[0], async (page) => {
    await gameLauncher(page).click();
    const panel = page.getByRole('dialog');
    const bounds = await panel.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= 340 && bounds.y + bounds.height <= 510);
    await page.getByRole('button', { name: /Cat Dash/ }).click();
    await page.getByRole('button', { name: 'Start run' }).click();
    const canvas = panel.locator('.track canvas');
    const center = await canvas.evaluate((item) => item.toDataURL());
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction((image) => document.querySelector('catche-arcade').shadowRoot
      .querySelector('.track canvas').toDataURL() !== image, center);
    await page.getByRole('button', { name: 'Close arcade' }).click();
    await gameLauncher(page).click();
    await page.getByRole('button', { name: 'Resume run' }).click();
    await page.getByRole('button', { name: 'Pause run' }).click();
    await page.getByText('Run paused').waitFor();
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
  }, { width: 340, height: 510 });
});

test('quiz calls Open Trivia DB through the worker, saves stars across tabs and uses offline questions on failure', async () => {
  const fixtureResults = Array.from({ length: 5 }, (_, index) => {
    const encode = (text) => Buffer.from(text).toString('base64');
    return {
      question: encode(`Question <b>${index + 1}</b>?`),
      correct_answer: encode('Correct choice'),
      incorrect_answers: ['Wrong α', 'Wrong β', 'Wrong γ'].map(encode),
    };
  });
  await worker.evaluate(({ results, url }) => {
    globalThis.previousFetch = globalThis.fetch;
    globalThis.fetch = async (input, options) => {
      if (input !== url || options.credentials !== 'omit') throw new Error('Unexpected trivia request');
      return Response.json({ response_code: 0, results });
    };
  }, { results: fixtureResults, url: TRIVIA_URL });

  try {
    await withPage(providers[0], async (page) => {
      await gameLauncher(page).click();
      await page.getByRole('button', { name: /Pocket Quiz/ }).click();
      await page.getByRole('link', { name: 'Open Trivia DB' }).waitFor();
      await page.getByText('Question <b>1</b>?', { exact: true }).waitFor();
      for (let index = 0; index < 5; index += 1) {
        await page.getByRole('button', { name: 'Correct choice' }).click();
        await page.getByText('Correct! You earned a star.').waitFor();
        await page.getByRole('button', { name: index === 4 ? 'See score' : 'Next question' }).click();
      }
      await page.getByText('You got 5 out of 5!').waitFor();
      await page.waitForFunction(() => document.querySelector('catche-arcade').shadowRoot
        .querySelector('.balance').getAttribute('aria-label') === 'Open mascot shop, 5 stars');
    });

    // Ensure this exercises a failed request after the API's minimum five-second interval.
    await worker.evaluate(() => {
      const realClock = Date.now;
      globalThis.previousNow = realClock;
      Date.now = () => realClock() + 6000;
      globalThis.fetch = async () => { throw new Error('Offline'); };
    });
    await withPage(providers[2], async (page) => {
      await gameLauncher(page).click();
      assert.equal(await page.locator('.balance').getAttribute('aria-label'), 'Open mascot shop, 5 stars');
      await page.getByRole('button', { name: /Pocket Quiz/ }).click();
      await page.getByText('Offline question pack', { exact: true }).waitFor();
      assert.equal(await page.locator('.quiz-options button').count(), 4);
    });
  } finally {
    await worker.evaluate(() => {
      globalThis.fetch = globalThis.previousFetch;
      if (globalThis.previousNow) Date.now = globalThis.previousNow;
    });
  }
});

test('Star Wheel resolves a spin and permits another', async () => {
  await withPage(providers[1], async (page) => {
    await gameLauncher(page).click();
    await page.getByRole('button', { name: /Star Wheel/ }).click();
    await page.getByRole('button', { name: 'Spin the wheel' }).click();
    await page.getByRole('button', { name: 'Spin again', exact: true }).waitFor();
    const result = await page.locator('.wheel-result').innerText();
    assert.match(result, /^(You won [135] stars?!|Cat Dash|Pocket Quiz|Spin again)$/);
    const firstAngle = await page.locator('.wheel').evaluate((wheel) => wheel.style.transform);
    await page.getByRole('button', { name: 'Spin again', exact: true }).click();
    await page.getByRole('button', { name: 'Spin again', exact: true }).waitFor();
    const secondAngle = await page.locator('.wheel').evaluate((wheel) => wheel.style.transform);
    assert.notEqual(firstAngle, secondAngle);
  });
});

test('the Figma mascot shop preserves existing stars, equips accessories and syncs to another tab', async () => {
  const beforeShop = await worker.evaluate(async () => {
    const { catcheStats } = await chrome.storage.local.get('catcheStats');
    await chrome.storage.local.set({ catcheStats: { stars: 8, bestRun: 37 } });
    return catcheStats;
  });
  try {
    await withPage(providers[0], async (page) => {
      await gameLauncher(page).click();
      await page.getByRole('heading', { name: 'Pip’s in your corner.' }).waitFor();
      assert.equal(await page.getByText('Best dash 37').count(), 1);
      await page.getByRole('button', { name: 'Open mascot shop, 8 stars' }).click();
      await page.getByRole('heading', { name: 'Mascot shop' }).waitFor();
      assert.equal(await page.getByRole('button', { name: 'Unlock Mochi for 15 stars' }).isDisabled(), true);
      await page.getByRole('button', { name: 'Little extras' }).click();
      await page.getByRole('button', { name: 'Unlock Day-off cap for 6 stars' }).click();
      await page.getByText('Day-off cap equipped.').waitFor();
      await page.getByRole('button', { name: 'Open mascot shop, 2 stars' }).waitFor();

      await withPage(providers[1], async (secondTab) => {
        await gameLauncher(secondTab).click();
        await secondTab.getByRole('button', { name: 'Open mascot shop, 2 stars' }).click();
        await secondTab.getByText('Wearing Day-off cap').waitFor();
        await secondTab.getByRole('button', { name: 'Equip Sprout' }).click();
        await secondTab.getByText('Sprout equipped.').waitFor();
      });

      await page.keyboard.press('Escape');
      await page.getByRole('heading', { name: 'Sprout’s in your corner.' }).waitFor();
      assert.equal(await page.locator('.hero-portrait .mascot-art').isVisible(), true);
      await page.getByRole('button', { name: /Cat Dash/ }).click();
      await page.getByRole('button', { name: 'Open mascot shop, 2 stars' }).click();
      await page.getByRole('button', { name: 'Back to arcade' }).click();
      await page.getByRole('button', { name: 'Start run' }).waitFor();
    }, { width: 340, height: 510 });
  } finally {
    await worker.evaluate(async (stats) => {
      if (stats) await chrome.storage.local.set({ catcheStats: stats });
      else await chrome.storage.local.remove('catcheStats');
    }, beforeShop);
  }
});

test('unrelated origins get no overlay', async () => {
  const page = await context.newPage();
  try {
    await page.route('https://example.com/**', (route) => route.fulfill({ contentType: 'text/html', body: fixture }));
    await page.goto('https://example.com/');
    assert.equal(await page.locator('catche-arcade').count(), 0);
  } finally {
    await page.close();
  }
});

test('live Gemini shell opens the arcade and the extension fetches an online quiz', {
  skip: process.env.CATCHE_LIVE !== '1',
}, async () => {
  const liveProfile = await mkdtemp(join(tmpdir(), 'catche-live-'));
  let liveContext;
  try {
    liveContext = await launch(liveProfile);
    const page = await liveContext.newPage();
    page.setDefaultTimeout(7000);
    const response = await page.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded', timeout: 20000 });
    assert.equal(response?.ok(), true);
    await page.locator('catche-arcade').waitFor({ timeout: 15000 });
    await exposeShadowForTesting(page);
    await gameLauncher(page).click();
    await page.getByRole('button', { name: /Pocket Quiz/ }).click();
    await page.getByRole('link', { name: 'Open Trivia DB' }).waitFor({ timeout: 12000 });
    assert.equal(await page.locator('.quiz-options button').count(), 4);
  } finally {
    try {
      await liveContext?.close();
    } finally {
      await rm(liveProfile, { recursive: true, force: true });
    }
  }
});
