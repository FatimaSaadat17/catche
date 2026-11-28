import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { chromium } from 'playwright';
import { createCatcheServer, resourceUri } from '../chatgpt/server.mjs';
import { TRIVIA_URL } from '../src/protocol.js';

const encode = (value) => Buffer.from(value).toString('base64');
const results = Array.from({ length: 5 }, (_, index) => ({
  question: encode(`Which answer belongs to round ${index + 1}?`),
  correct_answer: encode('A little star'),
  incorrect_answers: ['A crate', 'A shell', 'A boot'].map(encode),
}));

let server;
let origin = process.env.CATCHE_MCP_ORIGIN;
let browser;
let client;
let widget;

before(async () => {
  const external = Boolean(origin);
  if (!origin) {
    server = await createCatcheServer({
      fetcher: async (url, options) => {
        assert.equal(url, TRIVIA_URL);
        assert.equal(options.credentials, 'omit');
        return Response.json({ response_code: 0, results });
      },
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = `http://127.0.0.1:${server.address().port}`;
  }
  client = new Client({ name: 'Catche test', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', origin)));
  const view = await client.readResource({ uri: resourceUri });
  assert.equal(view.contents[0].mimeType, 'text/html;profile=mcp-app');
  widget = view.contents[0].text;
  if (!external) browser = await chromium.launch({ channel: 'chromium', headless: true });
});

after(async () => {
  await browser?.close();
  await client?.close();
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('native MCP endpoint advertises the widget, launch entrypoints, and a game-scoped quiz tool', async () => {
  const { tools } = await client.listTools();
  const launch = tools.find((tool) => tool.name === 'open_catche');
  assert.equal(launch._meta.ui.resourceUri, resourceUri);
  assert.deepEqual(launch._meta['openai/ui'].entrypoints, [{ type: 'global' }, { type: 'thread' }]);
  assert.deepEqual(tools.find((tool) => tool.name === 'catche_quiz')._meta.ui.visibility, ['app']);
  const { resources } = await client.listResources();
  assert.equal(resources[0].uri, resourceUri);
  const { contents } = await client.readResource({ uri: resourceUri });
  assert.deepEqual(contents[0]._meta['openai/ui'].availableDisplayModes, ['inline', 'fullscreen', 'pip']);
  assert.match(widget, /id="root"/);
  assert.deepEqual((await client.callTool({ name: 'open_catche', arguments: {} })).structuredContent, { game: 'lobby' });
  assert.deepEqual((await client.callTool({ name: 'open_catche', arguments: { game: 'runner' } })).structuredContent, { game: 'runner' });
  assert.equal((await client.callTool({ name: 'open_catche', arguments: { game: 'unknown' } })).isError, true);
});

test('the live or fixture-backed quiz returns five valid answer sets', async () => {
  const quiz = await client.callTool({ name: 'catche_quiz', arguments: {} });
  assert.ok(['online', 'offline'].includes(quiz.structuredContent.source));
  if (server) assert.equal(quiz.structuredContent.source, 'online');
  assert.equal(quiz.structuredContent.questions.length, 5);
  for (const question of quiz.structuredContent.questions) {
    assert.equal(question.options.length, 4);
    assert.equal(question.options.filter((answer) => answer === question.correct).length, 1);
  }
  const repeat = await client.callTool({ name: 'catche_quiz', arguments: {} });
  assert.equal(repeat.structuredContent.source, 'offline');
});

test('the actual Figma export renders its landing, shop, river and block screens under CSP', {
  skip: Boolean(process.env.CATCHE_MCP_ORIGIN),
}, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.goto(origin);
    await page.getByRole('heading', { name: 'What will we make today?' }).waitFor();
    await page.getByRole('complementary', { name: 'Workspace navigation' }).waitFor();
    assert.equal(await page.getByRole('img', { name: /Pip, a sunny yellow/ }).count(), 2);
    assert.equal(await page.locator('.chat-home').evaluate((element) => getComputedStyle(element).display), 'grid');
    if (process.env.CATCHE_SCREENSHOT) {
      await page.screenshot({ path: process.env.CATCHE_SCREENSHOT });
    }
    await page.getByRole('button', { name: 'Open mascot shop, 0 coins' }).click();
    await page.getByRole('heading', { name: 'A little more personality.' }).waitFor();
    await page.getByRole('button', { name: 'Equip Sprout' }).click();
    await page.getByRole('button', { name: 'Close mascot shop' }).click();
    await page.reload();
    await page.getByRole('button', { name: /Sprout’s in your corner/ }).waitFor();
    await page.getByRole('button', { name: /A little play while the big idea/ }).click();
    await page.getByRole('heading', { name: 'Small boat. Big ideas.' }).waitFor();
    await page.locator('.native-game-menu summary').click();
    await page.getByRole('button', { name: 'Block Playground', exact: true }).click();
    await page.getByRole('heading', { name: 'A place for everything.' }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test('the MCP Apps host can float a running game and receive an explicitly submitted prompt', {
  skip: Boolean(process.env.CATCHE_MCP_ORIGIN),
}, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(`${origin}/fixture`, (route) => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>MCP host fixture</title>',
  }));
  await page.exposeFunction('testCallServerTool', (params) => client.callTool(params));
  try {
    const initial = await client.callTool({ name: 'open_catche', arguments: { game: 'runner' } });
    await page.goto(`${origin}/fixture`);
    await page.evaluate(({ html, result }) => {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'width: 1080px; height: 900px; border: 0;';
      iframe.sandbox = 'allow-scripts';
      globalThis.hostEvents = [];
      window.addEventListener('message', async (event) => {
        if (event.source !== iframe.contentWindow) return;
        const message = event.data;
        const send = (payload) => iframe.contentWindow.postMessage({ jsonrpc: '2.0', ...payload }, '*');
        const resolve = (result) => send({ id: message.id, result });
        if (message.method === 'ui/initialize') {
          resolve({
            protocolVersion: message.params.protocolVersion,
            hostInfo: { name: 'Test ChatGPT host', version: '1.0.0' },
            hostCapabilities: { message: { text: {} }, serverTools: {} },
            hostContext: { displayMode: 'inline', availableDisplayModes: ['inline', 'pip', 'fullscreen'] },
          });
        } else if (message.method === 'ui/notifications/initialized') {
          send({ method: 'ui/notifications/tool-result', params: result });
        } else if (message.method === 'ui/request-display-mode') {
          const { mode } = message.params;
          iframe.style.width = mode === 'pip' ? '390px' : '1080px';
          iframe.style.height = mode === 'pip' ? '490px' : '900px';
          globalThis.hostEvents.push({ mode });
          resolve({ mode });
        } else if (message.method === 'ui/message') {
          globalThis.hostEvents.push({ prompt: message.params.content[0].text });
          resolve({});
        } else if (message.method === 'tools/call') {
          globalThis.hostEvents.push({ tool: message.params.name });
          resolve(await globalThis.testCallServerTool(message.params));
        }
      });
      iframe.srcdoc = html;
      document.body.append(iframe);
    }, { html: widget, result: initial });
    const frame = page.frameLocator('iframe');
    await frame.getByRole('heading', { name: 'Cat Dash' }).waitFor();
    await frame.getByRole('button', { name: 'Start run' }).click();
    await frame.getByRole('button', { name: 'Float in chat' }).click();
    await frame.locator('.native-app[data-mode="pip"]').waitFor();
    await frame.getByRole('button', { name: 'Pause run' }).waitFor();
    assert.equal(await frame.locator('.native-app').evaluate((element) => element.scrollWidth <= innerWidth), true);
    await frame.locator('.native-game-menu summary').click();
    await frame.getByRole('button', { name: 'Pocket Quiz', exact: true }).click();
    await frame.getByText(/Question 1 of 5/).waitFor();
    await frame.locator('.quiz-options button').first().click();
    await frame.getByRole('button', { name: 'Next question' }).click();

    await frame.locator('.native-game-menu summary').click();
    await frame.getByRole('button', { name: 'Star Wheel', exact: true }).click();
    await frame.getByRole('button', { name: 'Spin the wheel' }).click();
    await frame.getByRole('button', { name: 'Spin again', exact: true }).waitFor();

    await frame.getByRole('button', { name: 'Full screen' }).click();
    await frame.getByRole('button', { name: 'Playground' }).click();
    await frame.getByRole('textbox', { name: 'Describe the website you want to make' }).fill('Build a garden planner.');
    await frame.getByRole('button', { name: 'Send prompt and play' }).click();
    await frame.getByRole('heading', { name: 'Small boat. Big ideas.' }).waitFor();
    await page.waitForFunction(() => globalThis.hostEvents.some((event) => event.prompt));
    assert.deepEqual(await page.evaluate(() => globalThis.hostEvents), [
      { mode: 'pip' },
      { tool: 'catche_quiz' },
      { mode: 'fullscreen' },
      { prompt: 'Build a garden planner.' },
    ]);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});
