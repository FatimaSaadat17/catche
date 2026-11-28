import { HOSTS, STORAGE_KEY, TRIVIA_URL, readStats, recordResult } from './protocol.js';
import { offlineQuiz, parseTrivia } from './trivia.js';
import { readWardrobe, selectItem } from './wardrobe.js';

let writes = Promise.resolve();
let lastTriviaRequest = -Infinity;
let triviaInFlight;

function updateStats(update) {
  const write = writes.then(async () => {
    const { [STORAGE_KEY]: stored } = await chrome.storage.local.get(STORAGE_KEY);
    const previous = { ...readStats(stored), wardrobe: readWardrobe(stored?.wardrobe) };
    const stats = update(previous);
    if (stats !== previous) await chrome.storage.local.set({ [STORAGE_KEY]: stats });
    return stats;
  });
  writes = write.catch(() => {});
  return write;
}

function saveResult(result) {
  return updateStats((previous) => ({
    ...recordResult(previous, result),
    wardrobe: previous.wardrobe,
  }));
}

function equipItem(id) {
  return updateStats((previous) => {
    const selection = selectItem(previous.wardrobe, id, previous.stars);
    if (!selection) return previous;
    return { ...previous, stars: previous.stars - selection.cost, wardrobe: selection.wardrobe };
  });
}

async function fetchTrivia() {
  try {
    const response = await fetch(TRIVIA_URL, {
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) throw new Error('Trivia request failed.');
    const questions = parseTrivia(await response.json());
    if (questions.length) return { questions, source: 'online' };
  } catch {
    // Network failures and unavailable question sets use the bundled quiz.
  }
  return { questions: offlineQuiz(), source: 'offline' };
}

function quiz() {
  if (triviaInFlight) return triviaInFlight;
  const now = Date.now();
  if (now - lastTriviaRequest < 5000) {
    return Promise.resolve({ questions: offlineQuiz(), source: 'offline' });
  }
  lastTriviaRequest = now;
  triviaInFlight = fetchTrivia().finally(() => { triviaInFlight = undefined; });
  return triviaInFlight;
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !sender.url || sender.frameId !== 0) return;
  const origin = new URL(sender.url);
  if (origin.protocol !== 'https:' || !Object.hasOwn(HOSTS, origin.hostname)) return;

  let result;
  switch (message?.type) {
    case 'catche:quiz':
      result = quiz();
      break;
    case 'catche:result':
      result = saveResult(message.result);
      break;
    case 'catche:equip':
      result = equipItem(message.item);
      break;
    default:
      return;
  }
  result.then((value) => respond({ value }), () => respond({ error: 'Catche could not complete the request.' }));
  return true;
});

chrome.action.onClicked.addListener((tab) => {
  if (Number.isInteger(tab.id)) chrome.tabs.sendMessage(tab.id, { type: 'catche:toggle' }).catch(() => {});
});
