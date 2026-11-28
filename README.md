# Catche for ChatGPT

Catche is a native MCP app for ChatGPT. Open the arcade in chat, or use **Full screen** to see the full playground from the Figma Make export. **Float in chat** keeps the active game in ChatGPT’s picture-in-picture window on supported devices.

The original Figma React screens, CSS, Pip artwork, mascot shop, Little River Run, and Block Playground live in `chatgpt/ui/`. The **Games** menu also offers Cat Dash, Pocket Quiz, and Star Wheel. The last screen of the original block game previews the sample dashboard you arranged.

## Run locally

Use Node.js 22 or later.

```sh
npm ci
npm start
```

Open http://127.0.0.1:8787 to preview the playground. The same server exposes the MCP app at `/mcp` and a readiness check at `/healthz`. Set `HOST=0.0.0.0` when your hosting platform requires it, and use its `PORT` and HTTPS configuration. A deployment should build with `npm ci && npm run build` and start with `node chatgpt/server.mjs`.

## Connect in ChatGPT

1. Run the server behind HTTPS or a supported development tunnel.
2. Open **ChatGPT → Plugins → + → Add custom MCP server**. Enter **Catche** and your server’s HTTPS URL ending in `/mcp`. The arcade uses no login.
3. Create and install the plugin. In a new chat, select **@Catche** and ask **Open Catche** or **Play Cat Dash**. Select **Float in chat** on the widget to play while the conversation continues.

The app opens when invoked or launched from its entrypoint. Start it before sending the prompt you want to play alongside. ChatGPT manages the conversation and the availability of picture-in-picture. [OpenAI connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt)

## Test

```sh
npm test
npx playwright install chromium
npm run test:chatgpt
```

The native suite tests the Streamable HTTP MCP endpoint, loads its actual widget in Chromium, and exercises display-mode changes and message delivery through a test host. Run `CATCHE_MCP_ORIGIN=https://your-deployment.example node --test tests/chatgpt.test.mjs` to check a deployed MCP endpoint.

## Privacy

Catche sends a composer prompt to ChatGPT only if you submit it from the widget. The app server does not receive your prompts or replies. Mascot unlocks and coins are kept in widget or browser storage. The quiz server requests question sets from [Open Trivia DB](https://opentdb.com/api_config.php), with an offline pack for outages or rate limits. Live trivia data is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

The earlier browser extension is available in the [1.1.0 release](https://github.com/FatimaSaadat17/catche/releases/tag/v1.1.0). Its build and tests use `npm run build:extension` and `npm run test:e2e`.
