import styles from './panel.css';
import { drawTrack } from './art.js';
import { mountQuiz, mountRunner, mountWheel } from './games.js';
import { coinIcon, mascotArt, sparkIcon } from './mascot-art.js';
import { AUTO_OPEN_KEY, HOSTS, STORAGE_KEY, readStats } from './protocol.js';
import { watchResponse } from './response-status.js';
import { newRun } from './runner.js';
import { mountShop } from './shop.js';
import { catalog, readWardrobe } from './wardrobe.js';

const games = {
  runner: { title: 'Cat Dash', mount: mountRunner },
  quiz: { title: 'Pocket Quiz', mount: mountQuiz },
  wheel: { title: 'Star Wheel', mount: mountWheel },
};

const host = HOSTS[location.hostname];
if (host && !document.querySelector('catche-arcade')) mountArcade(host);

function mountArcade(provider) {
  const root = document.createElement('catche-arcade');
  const shadow = root.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  shadow.adoptedStyleSheets = [sheet];

  const dashPreview = newRun();
  dashPreview.objects = [
    { lane: 2, depth: 0.66, pickup: true },
    { lane: 0, depth: 0.56, pickup: false },
    { lane: 1, depth: 0.31, pickup: true },
  ];

  const container = document.createElement('div');
  container.innerHTML = `
    <section class="panel" id="arcade-panel" role="dialog" aria-label="Catche arcade" hidden>
      <header class="topbar">
        <div class="wordmark">${sparkIcon} catche</div>
        <button class="balance" type="button" aria-label="Open mascot shop, 0 stars" aria-expanded="false" aria-controls="catche-shop">
          ${coinIcon} <b>0</b><span class="shop-label">Shop <span aria-hidden="true">›</span></span>
        </button>
        <button class="icon close" aria-label="Close arcade">×</button>
      </header>
      <div class="chat-status" role="status" data-state="idle"><i aria-hidden="true"></i><span></span></div>
      <div class="panel-scroll">
        <div class="lobby">
          <div class="hero">
            <div class="hero-portrait"></div>
            <div><h1><span data-hero-buddy>Pip</span>’s in your corner.</h1><p>Pick a game while you wait.</p></div>
          </div>
          <div class="arcade">
            <button class="card featured" data-game="runner">
              <div class="card-art dash-art"><canvas width="320" height="210" aria-hidden="true"></canvas></div>
              <span class="card-copy"><strong>Cat Dash</strong><small>Jump, dodge, collect.</small></span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </button>
            <div class="card-row">
              <button class="card" data-game="quiz">
                <div class="card-art quiz-art" aria-hidden="true"><i></i><b>?</b><span>✦</span></div>
                <span class="card-copy"><strong>Pocket Quiz</strong><small>Five quick questions.</small></span>
                <span class="card-arrow" aria-hidden="true">↗</span>
              </button>
              <button class="card" data-game="wheel">
                <div class="card-art wheel-art" aria-hidden="true"><i></i><b>★</b><span>✧</span></div>
                <span class="card-copy"><strong>Star Wheel</strong><small>Spin for a surprise.</small></span>
                <span class="card-arrow" aria-hidden="true">↗</span>
              </button>
            </div>
          </div>
          <footer class="lobby-footer">
            <label><input type="checkbox" data-auto-open> Open when a reply starts</label>
            <span class="personal-best">Best dash <b>0</b></span>
          </footer>
        </div>
        <div class="game" hidden>
          <button class="back secondary">← All games</button>
          <h2 tabindex="-1"></h2>
          <div class="game-content"></div>
        </div>
        <div class="shop" id="catche-shop" hidden></div>
        <p class="notice" role="status" hidden></p>
      </div>
      <button class="return-chat secondary" hidden>Back to chat <span aria-hidden="true">↗</span></button>
    </section>
    <button class="launcher" aria-label="Open Catche arcade" aria-controls="arcade-panel" aria-expanded="false">
      ${sparkIcon}<b>Catche</b><i aria-hidden="true" hidden></i>
    </button>`;
  shadow.append(...container.childNodes);

  const panel = shadow.querySelector('.panel');
  const launcher = shadow.querySelector('.launcher');
  const status = shadow.querySelector('.chat-status');
  const scroller = shadow.querySelector('.panel-scroll');
  const returnChat = shadow.querySelector('.return-chat');
  const lobby = shadow.querySelector('.lobby');
  const heroPortrait = shadow.querySelector('.hero-portrait');
  const heroBuddy = shadow.querySelector('[data-hero-buddy]');
  const game = shadow.querySelector('.game');
  const gameArea = shadow.querySelector('.game-content');
  const gameHeading = game.querySelector('h2');
  const shop = shadow.querySelector('.shop');
  const closeButton = shadow.querySelector('.close');
  const balance = shadow.querySelector('.balance');
  const stars = balance.querySelector('b');
  const best = shadow.querySelector('.personal-best b');
  const notice = shadow.querySelector('.notice');
  const auto = shadow.querySelector('[data-auto-open]');
  let activeView;
  let open = false;
  let state = 'idle';
  let lastGame;
  let previousFocus;
  let outsideFocus = document.activeElement;
  let arcadeScroll = 0;
  let lastBuddy;

  drawTrack(lobby.querySelector('.dash-art canvas'), dashPreview);
  const shopView = mountShop(shop, (item) => request('catche:equip', { item }), () => toggleShop(false));
  updateStats();

  function updateStats(value) {
    const stats = readStats(value);
    const wardrobe = readWardrobe(value?.wardrobe);
    stars.textContent = stats.stars.toLocaleString();
    balance.setAttribute('aria-label', `Open mascot shop, ${stats.stars} ${stats.stars === 1 ? 'star' : 'stars'}`);
    best.textContent = stats.bestRun.toLocaleString();
    const buddy = `${wardrobe.mascot}:${wardrobe.accessory}`;
    if (buddy !== lastBuddy) {
      lastBuddy = buddy;
      heroPortrait.innerHTML = mascotArt(wardrobe.mascot, wardrobe.accessory);
      heroBuddy.textContent = catalog[wardrobe.mascot].name;
    }
    shopView.update({ ...stats, wardrobe });
  }

  function togglePanel(show, focus = true) {
    if (open === show) return;
    if (show) previousFocus = document.activeElement === root ? outsideFocus : document.activeElement;
    open = show;
    panel.hidden = !show;
    launcher.hidden = show;
    launcher.setAttribute('aria-expanded', String(show));
    if (show && focus) closeButton.focus({ preventScroll: true });
    if (show) return;
    activeView?.pause?.();
    if (focus && (!(previousFocus instanceof HTMLElement) || !previousFocus.isConnected || previousFocus === document.body)) {
      launcher.focus({ preventScroll: true });
    } else if (focus) {
      previousFocus.focus({ preventScroll: true });
    }
  }

  function setStatus(next) {
    state = next;
    const text = {
      idle: 'Arcade open any time',
      responding: `${provider.name} is replying…`,
      ready: `${provider.name} finished replying`,
    }[state];
    status.dataset.state = state;
    panel.dataset.state = state;
    status.querySelector('span').textContent = text;
    launcher.querySelector('i').hidden = state === 'idle';
    launcher.dataset.state = state;
    launcher.title = state === 'idle' ? 'Open Catche arcade' : `Open Catche arcade · ${text}`;
    launcher.setAttribute('aria-label', launcher.title);
    returnChat.hidden = state !== 'ready';
    if (state === 'responding' && auto.checked) togglePanel(true, false);
  }

  function report(message) {
    notice.textContent = message;
    notice.hidden = false;
  }

  async function request(type, payload) {
    const response = await chrome.runtime.sendMessage({ type, ...payload });
    if (response?.error || !response?.value) throw new Error('Catche request failed.');
    return response.value;
  }

  function saveResult(result) {
    request('catche:result', { result }).catch(() => report('Progress could not be saved. Reload this tab to reconnect Catche.'));
  }

  function toggleShop(show) {
    if (shop.hidden === !show) return;
    if (show) {
      arcadeScroll = scroller.scrollTop;
      activeView?.pause?.();
    }
    shop.hidden = !show;
    lobby.hidden = show || Boolean(activeView);
    game.hidden = show || !activeView;
    balance.setAttribute('aria-expanded', String(show));
    scroller.scrollTop = show ? 0 : arcadeScroll;
    if (show) shopView.focus();
    else balance.focus({ preventScroll: true });
  }

  function renderLobby() {
    activeView?.dispose?.();
    activeView = undefined;
    gameArea.replaceChildren();
    lobby.hidden = false;
    game.hidden = true;
    scroller.scrollTop = 0;
    shadow.querySelector(`[data-game="${lastGame}"]`)?.focus({ preventScroll: true });
  }

  function openGame(id) {
    const selected = games[id];
    if (!selected) return;
    activeView?.dispose?.();
    notice.hidden = true;
    lastGame = id;
    lobby.hidden = true;
    game.hidden = false;
    scroller.scrollTop = 0;
    gameHeading.textContent = selected.title;
    if (id === 'quiz') {
      activeView = selected.mount(gameArea, () => request('catche:quiz'), saveResult);
    } else {
      activeView = selected.mount(gameArea, saveResult, openGame);
    }
    gameHeading.focus({ preventScroll: true });
  }

  launcher.addEventListener('click', () => togglePanel(true));
  closeButton.addEventListener('click', () => togglePanel(false));
  balance.addEventListener('click', () => toggleShop(shop.hidden));
  returnChat.addEventListener('click', () => togglePanel(false));
  shadow.querySelector('.back').addEventListener('click', renderLobby);
  for (const card of shadow.querySelectorAll('[data-game]')) {
    card.addEventListener('click', () => openGame(card.dataset.game));
  }
  shadow.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    if (!shop.hidden) toggleShop(false);
    else togglePanel(false);
  });
  document.addEventListener('focusin', (event) => {
    if (event.target !== root) outsideFocus = event.target;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) activeView?.pause?.();
  });
  chrome.runtime.onMessage.addListener((message, sender) => {
    if (sender.id === chrome.runtime.id && message?.type === 'catche:toggle') togglePanel(!open);
  });

  auto.addEventListener('change', () => {
    chrome.storage.local.set({ [AUTO_OPEN_KEY]: auto.checked }).catch(() => report('The arcade preference could not be saved.'));
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[STORAGE_KEY]) updateStats(changes[STORAGE_KEY].newValue);
    if (changes[AUTO_OPEN_KEY]) auto.checked = changes[AUTO_OPEN_KEY].newValue === true;
  });
  chrome.storage.local.get([STORAGE_KEY, AUTO_OPEN_KEY]).then((stored) => {
    updateStats(stored[STORAGE_KEY]);
    auto.checked = stored[AUTO_OPEN_KEY] === true;
    if (auto.checked && state === 'responding') togglePanel(true, false);
  }).catch(() => {});
  setStatus('idle');

  document.body.append(root);
  watchResponse(provider, setStatus);
}
