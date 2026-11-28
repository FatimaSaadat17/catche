# Catche

Catche adds a small arcade to the web versions of ChatGPT, Claude, and Gemini. Open the floating Catche button whenever you want a quick game. When Catche detects a reply starting or ending, it updates the launcher and the arcade. Enable **Open when a reply starts** if you want the arcade to open automatically while you stay focused in the chat.

- **Cat Dash** is a three-lane cat runner. Use the arrow keys or on-screen controls to dodge crates, jump, and collect stars.
- **Pocket Quiz** serves five multiple-choice questions from [Open Trivia DB](https://opentdb.com/api_config.php), with a bundled question pack for offline play, errors, and rate limits. Online questions are licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Star Wheel** offers stars, another spin, or a shortcut into one of the games.

The arcade uses the original Figma Make export’s Pip artwork, color palette, and mascot shop. Open **Shop** to equip Pip or Sprout, or spend stars on the other mascots and accessories.

## Install in Chrome or Edge

1. Download and extract the ZIP from the [Catche releases page](https://github.com/FatimaSaadat17/catche/releases/latest).
2. Open `chrome://extensions` in Chrome (119+) or `edge://extensions` in Edge and turn on **Developer mode**.
3. Select **Load unpacked** and choose the extracted folder containing `manifest.json`.
4. Reload an open [ChatGPT](https://chatgpt.com/), [Claude](https://claude.ai/), or [Gemini](https://gemini.google.com/app) tab. Select **Catche** in the bottom right or pin and use its toolbar button.

Catche is a Chromium extension for the desktop websites. The launcher works independently of reply detection. Detection looks for each site's visible stop control, so website changes and some languages can affect the status indicator.

## Build and test

Run these commands with Node.js 22+.

```sh
npm ci
npm test
npx playwright install chromium
npm run test:e2e
npm run package
```

`npm run build` creates the unpacked extension in `dist/`. The package command also requires `zip` and writes a versioned archive to `artifacts/`. The browser suite loads the actual extension in a fresh Chromium profile and exercises the three chat integrations against controlled pages. Run `CATCHE_LIVE=1 npm run test:e2e` to include the public Gemini page and live trivia service.

## Privacy

Reply detection checks whether a supported site's stop button is visible. Catche does not read, store, or send chat prompts or responses. Star totals, the best dash score, the auto-open setting, and the mascot wardrobe are stored locally through browser extension storage. Starting a quiz sends a request to Open Trivia DB for five questions. The request includes the quiz settings and standard connection information such as the IP address, with no account or chat data attached.
