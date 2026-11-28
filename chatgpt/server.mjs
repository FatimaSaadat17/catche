import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';
import { TRIVIA_URL } from '../src/protocol.js';
import { offlineQuiz, parseTrivia } from '../src/trivia.js';
import { displayModes, gameIds, games } from './catalog.mjs';

export const resourceUri = 'ui://catche/arcade-v2.html';
const version = '2.0.0';
const toolAnnotations = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };
const launchGame = z.enum(['lobby', ...gameIds]);
const quizSchema = z.object({
  questions: z.array(z.object({
    prompt: z.string(),
    correct: z.string(),
    options: z.array(z.string()).length(4),
  })).length(5),
  source: z.enum(['online', 'offline']),
});

function triviaService(fetcher) {
  let lastAttempt = -Infinity;
  let pending;
  const fallback = () => ({ questions: offlineQuiz(), source: 'offline' });

  return async () => {
    if (pending) return pending;
    if (Date.now() - lastAttempt < 5000) return fallback();
    lastAttempt = Date.now();
    pending = (async () => {
      try {
        const response = await fetcher(TRIVIA_URL, {
          credentials: 'omit',
          redirect: 'error',
          signal: AbortSignal.timeout(3500),
        });
        if (response.ok) {
          const questions = parseTrivia(await response.json());
          if (questions.length) return { questions, source: 'online' };
        }
      } catch {
        // Each quiz remains playable when the public provider is unavailable.
      }
      return fallback();
    })();
    try {
      return await pending;
    } finally {
      pending = undefined;
    }
  };
}

function createMcp(html, quiz) {
  const mcp = new McpServer({ name: 'Catche', version });
  const resourceMetadata = {
    ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } },
    'openai/ui': { availableDisplayModes: displayModes },
    'openai/widgetDescription': 'An arcade with the original Catche playground, Pip, and five games. The player can ask ChatGPT to keep it in picture-in-picture.',
  };

  registerAppResource(mcp, 'Catche playground', resourceUri, { _meta: resourceMetadata }, async () => ({
    contents: [{ uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: html, _meta: resourceMetadata }],
  }));

  registerAppTool(mcp, 'open_catche', {
    title: 'Open Catche arcade',
    description: 'Open the interactive Catche arcade when the user asks for Catche or one of its games. Choose lobby, river (Little River Run), assembly (Block Playground), runner (Cat Dash), quiz (Pocket Quiz), or wheel (Star Wheel). Call this only when the user requests the arcade or a game.',
    inputSchema: z.object({ game: launchGame.optional() }).strict(),
    outputSchema: z.object({ game: launchGame }),
    annotations: toolAnnotations,
    _meta: {
      ui: { resourceUri, visibility: ['model'] },
      'openai/outputTemplate': resourceUri,
      'openai/ui': { entrypoints: [{ type: 'global' }, { type: 'thread' }] },
    },
  }, async ({ game = 'lobby' }) => ({
    structuredContent: { game },
    content: [{
      type: 'text',
      text: game === 'lobby' ? 'Catche is open. Pick a game or select Float in chat.' :
        `${games[game].title} is open in Catche. Select Float in chat to keep playing alongside the conversation.`,
    }],
  }));

  mcp.registerTool('catche_quiz', {
    title: 'Load a Catche quiz round',
    description: 'Return a five-question round to the Catche widget from Open Trivia DB or the offline pack.',
    inputSchema: z.object({}).strict(),
    outputSchema: quizSchema,
    annotations: { readOnlyHint: true, idempotentHint: false, openWorldHint: true },
    _meta: { ui: { visibility: ['app'] }, 'openai/widgetAccessible': true },
  }, async () => ({ structuredContent: await quiz() }));

  return mcp;
}

export async function createCatcheServer({ fetcher = fetch } = {}) {
  const html = await readFile(new URL('dist/catche.html', import.meta.url), 'utf8');
  const quiz = triviaService(fetcher);

  return createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (request.method === 'GET' && path === '/healthz') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end('{"status":"ok"}');
      return;
    }
    if (request.method === 'GET' && path === '/') {
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'",
      }).end(html);
      return;
    }
    if (path !== '/mcp') {
      response.writeHead(404).end();
      return;
    }
    if (request.method !== 'POST') {
      response.writeHead(405, { Allow: 'POST' }).end();
      return;
    }

    const mcp = createMcp(html, quiz);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    response.on('close', () => { void mcp.close().catch(() => {}); });
    try {
      await mcp.connect(transport);
      await transport.handleRequest(request, response);
    } catch {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 8787);
  const server = await createCatcheServer();
  server.listen(port, host, () => console.log(`Catche is listening on http://${host}:${port}/mcp`));
}
