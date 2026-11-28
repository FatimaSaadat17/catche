import { drawTrack } from './art.js';
import { advanceRun, moveCat, newRun, runScore } from './runner.js';
import { offlineQuiz } from './trivia.js';
import { nextSpin, PRIZES } from './wheel.js';

export function mountRunner(area, saveResult) {
  area.innerHTML = `
    <div class="game-hud">
      <span><small>Score</small><b data-score>0</b></span>
      <span><small>Stars</small><b data-collected>0</b></span>
    </div>
    <div class="track" tabindex="0" role="group" aria-label="Cat Dash track" aria-describedby="dash-help">
      <canvas width="320" height="210" aria-hidden="true"></canvas>
      <div class="track-cover"><p>Ready to dash?</p><button class="primary">Start run</button></div>
    </div>
    <div class="runner-controls" aria-label="Cat Dash controls">
      <button data-move="left" aria-label="Move left">←</button>
      <button data-move="jump" aria-label="Jump">↑</button>
      <button data-move="right" aria-label="Move right">→</button>
    </div>
    <p class="game-help" id="dash-help">Arrow keys or on-screen buttons. Dodge crates and collect stars.</p>
    <button class="secondary dash-pause" hidden>Pause run</button>`;

  const track = area.querySelector('.track');
  const canvas = area.querySelector('canvas');
  const cover = area.querySelector('.track-cover');
  const coverText = cover.querySelector('p');
  const coverButton = cover.querySelector('button');
  const pauseButton = area.querySelector('.dash-pause');
  const scoreText = area.querySelector('[data-score]');
  const starsText = area.querySelector('[data-collected]');
  const keys = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ' ': 'jump' };
  let run = newRun();
  let state = 'idle';
  let frame = 0;
  let lastTime = 0;

  function paint() {
    drawTrack(canvas, run);
    const score = String(runScore(run));
    const stars = String(run.stars);
    if (scoreText.textContent !== score) scoreText.textContent = score;
    if (starsText.textContent !== stars) starsText.textContent = stars;
  }

  function showCover(message, action) {
    coverText.textContent = message;
    coverButton.textContent = action;
    cover.hidden = false;
    pauseButton.hidden = true;
  }

  function animate(now) {
    const seconds = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;
    advanceRun(run, seconds);
    paint();
    if (run.ended) {
      state = 'ended';
      frame = 0;
      showCover(`Score ${runScore(run)} · ${run.stars} ★`, 'Run again');
      if (area.contains(area.getRootNode().activeElement)) coverButton.focus({ preventScroll: true });
      saveResult({ stars: Math.min(run.stars, 100), bestRun: runScore(run) });
    } else {
      frame = requestAnimationFrame(animate);
    }
  }

  function pause() {
    if (state !== 'running') return;
    state = 'paused';
    cancelAnimationFrame(frame);
    frame = 0;
    showCover('Run paused', 'Resume run');
  }

  coverButton.addEventListener('click', () => {
    if (state !== 'paused') run = newRun();
    state = 'running';
    lastTime = 0;
    cover.hidden = true;
    pauseButton.hidden = false;
    paint();
    track.focus({ preventScroll: true });
    frame = requestAnimationFrame(animate);
  });

  pauseButton.addEventListener('click', () => {
    pause();
    coverButton.focus({ preventScroll: true });
  });

  area.addEventListener('keydown', onKey);
  function onKey(event) {
    if (state !== 'running' || !Object.hasOwn(keys, event.key)) return;
    if (event.key === ' ' && event.target instanceof HTMLButtonElement) return;
    event.stopPropagation();
    event.preventDefault();
    if (!event.repeat) moveCat(run, keys[event.key]);
  }

  for (const button of area.querySelectorAll('[data-move]')) {
    button.addEventListener('click', () => {
      if (state === 'running') moveCat(run, button.dataset.move);
    });
  }

  paint();
  return {
    pause,
    dispose() {
      cancelAnimationFrame(frame);
      area.removeEventListener('keydown', onKey);
    },
  };
}

export function mountQuiz(area, requestQuiz, saveResult) {
  area.innerHTML = `
    <div class="quiz-meta"><span data-progress></span><b data-quiz-score></b></div>
    <p class="quiz-question" aria-live="polite">Finding a few questions…</p>
    <div class="quiz-options"></div>
    <p class="quiz-feedback" role="status" hidden></p>
    <button class="primary quiz-next" hidden>Next question</button>
    <p class="game-help quiz-source"></p>`;

  const progress = area.querySelector('[data-progress]');
  const scoreText = area.querySelector('[data-quiz-score]');
  const prompt = area.querySelector('.quiz-question');
  const options = area.querySelector('.quiz-options');
  const feedback = area.querySelector('.quiz-feedback');
  const next = area.querySelector('.quiz-next');
  const sourceText = area.querySelector('.quiz-source');
  let questions = [];
  let index = 0;
  let score = 0;
  let loaded = false;
  let disposed = false;

  function showQuestion(focus = false) {
    const question = questions[index];
    progress.textContent = `Question ${index + 1} of ${questions.length}`;
    scoreText.textContent = `${score} ★`;
    prompt.textContent = question.prompt;
    options.replaceChildren();
    feedback.hidden = true;
    next.hidden = true;

    for (const [optionIndex, answer] of question.options.entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      const marker = document.createElement('span');
      marker.className = 'answer-marker';
      marker.setAttribute('aria-hidden', 'true');
      marker.textContent = 'ABCD'[optionIndex];
      const answerText = document.createElement('span');
      answerText.textContent = answer;
      button.append(marker, answerText);
      options.append(button);

      button.addEventListener('click', () => {
        if (button.disabled) return;
        const correct = answer === question.correct;
        if (correct) score += 1;
        scoreText.textContent = `${score} ★`;
        for (const [i, choice] of [...options.children].entries()) {
          choice.disabled = true;
          if (question.options[i] === question.correct) choice.dataset.answer = 'correct';
        }
        if (!correct) button.dataset.answer = 'incorrect';
        feedback.textContent = correct ? 'Correct! You earned a star.' : `The answer was ${question.correct}.`;
        feedback.hidden = false;
        next.textContent = index === questions.length - 1 ? 'See score' : 'Next question';
        next.hidden = false;
        next.focus({ preventScroll: true });
      });
    }
    if (focus) options.firstElementChild.focus({ preventScroll: true });
  }

  async function load() {
    loaded = false;
    index = 0;
    score = 0;
    next.hidden = true;
    sourceText.replaceChildren();
    prompt.textContent = 'Finding a few questions…';
    const quiz = await requestQuiz().catch(() => ({ questions: offlineQuiz(), source: 'offline' }));
    if (disposed) return;
    questions = quiz.questions;
    if (quiz.source === 'online') {
      const credit = document.createElement('a');
      credit.href = 'https://opentdb.com/';
      credit.target = '_blank';
      credit.rel = 'noopener noreferrer';
      credit.textContent = 'Open Trivia DB';
      const license = document.createElement('a');
      license.href = 'https://creativecommons.org/licenses/by-sa/4.0/';
      license.target = '_blank';
      license.rel = 'noopener noreferrer';
      license.textContent = 'CC BY-SA 4.0';
      sourceText.append('Questions from ', credit, ' · ', license);
    } else {
      sourceText.textContent = 'Offline question pack';
    }
    loaded = true;
    showQuestion();
  }

  next.addEventListener('click', () => {
    if (!loaded || next.hidden) return;
    if (index === questions.length) {
      progress.textContent = '';
      scoreText.textContent = '';
      load();
      return;
    }
    index += 1;
    if (index < questions.length) {
      showQuestion(true);
      return;
    }
    options.replaceChildren();
    feedback.hidden = true;
    progress.textContent = 'Quiz complete';
    prompt.textContent = `You got ${score} out of ${questions.length}!`;
    next.textContent = 'Play again';
    if (score) saveResult({ stars: score });
  });

  load();
  return { dispose() { disposed = true; } };
}

export function mountWheel(area, saveResult, openGame) {
  area.innerHTML = `
    <div class="wheel-stage">
      <span class="pointer" aria-hidden="true"></span><div class="wheel" aria-hidden="true"></div>
    </div>
    <p class="wheel-result" role="status">Spin for stars or a game.</p>
    <div class="wheel-actions">
      <button class="primary" data-spin>Spin the wheel</button>
      <button class="secondary" data-open-prize hidden></button>
    </div>`;

  const wheel = area.querySelector('.wheel');
  const result = area.querySelector('.wheel-result');
  const spin = area.querySelector('[data-spin]');
  const play = area.querySelector('[data-open-prize]');
  const step = 360 / PRIZES.length;
  wheel.style.background = `conic-gradient(from ${-step / 2}deg, ${PRIZES.map((prize, index) =>
    `${prize.color} ${index * step}deg ${(index + 1) * step}deg`).join(', ')})`;
  let angle = 0;
  let offeredGame;
  let disposed = false;

  for (const [index, prize] of PRIZES.entries()) {
    const label = document.createElement('span');
    label.className = 'wedge-label';
    label.style.setProperty('--angle', `${index * step}deg`);
    label.textContent = prize.mark;
    wheel.append(label);
  }

  spin.addEventListener('click', () => {
    const turn = nextSpin(angle);
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    angle = turn.angle;
    wheel.style.transform = `rotate(${angle}deg)`;
    spin.disabled = true;
    play.hidden = true;
    offeredGame = undefined;
    result.textContent = 'Spinning…';

    setTimeout(() => {
      const { prize } = turn;
      if (prize.stars) saveResult({ stars: prize.stars });
      if (disposed) return;
      result.textContent = prize.stars ? `You won ${prize.label}!` : prize.label;
      offeredGame = prize.game;
      if (offeredGame) {
        play.textContent = `Play ${prize.label}`;
        play.hidden = false;
      }
      spin.textContent = 'Spin again';
      spin.disabled = false;
    }, reduceMotion ? 0 : 1700);
  });

  play.addEventListener('click', () => {
    if (offeredGame) openGame(offeredGame);
  });
  return { dispose() { disposed = true; } };
}
