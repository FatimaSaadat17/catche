export const HOSTS = {
  'chatgpt.com': {
    name: 'ChatGPT',
    stop: '[data-testid="stop-button"], #composer-submit-button[aria-label="Stop generating" i]',
  },
  'claude.ai': {
    name: 'Claude',
    stop: '[data-testid="stop-button"], button[aria-label="Stop response" i], button[aria-label="Stop generating" i], button[aria-label="Stop" i]',
  },
  'gemini.google.com': {
    name: 'Gemini',
    stop: 'button.stop-button, button[aria-label="Stop response" i], button[aria-label="Stop generating" i]',
  },
};

export const STORAGE_KEY = 'catcheStats';
export const AUTO_OPEN_KEY = 'catcheAutoOpen';
export const TRIVIA_URL = 'https://opentdb.com/api.php?amount=5&type=multiple&difficulty=easy&encode=base64';

function nonnegativeInteger(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readStats(value) {
  return {
    stars: nonnegativeInteger(value?.stars),
    bestRun: nonnegativeInteger(value?.bestRun),
  };
}

export function recordResult(previous, result) {
  const stats = readStats(previous);
  const stars = nonnegativeInteger(result?.stars);
  const bestRun = nonnegativeInteger(result?.bestRun);
  if (stars > 100 || bestRun > 1000000) throw new Error('Invalid game result.');
  return {
    stars: Math.min(Number.MAX_SAFE_INTEGER, stats.stars + stars),
    bestRun: Math.max(stats.bestRun, bestRun),
  };
}
