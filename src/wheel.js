export const PRIZES = [
  { label: '3 stars', mark: '★ 3', stars: 3, color: '#f5dc84' },
  { label: 'Cat Dash', mark: 'DASH', game: 'runner', color: '#dfe9d4' },
  { label: '1 star', mark: '★ 1', stars: 1, color: '#f6c9b2' },
  { label: 'Pocket Quiz', mark: 'QUIZ', game: 'quiz', color: '#dcd8ee' },
  { label: '5 stars', mark: '★ 5', stars: 5, color: '#f5dc84' },
  { label: 'Spin again', mark: 'AGAIN', color: '#dfe9d4' },
];

const segment = 360 / PRIZES.length;
const circle = (angle) => ((angle % 360) + 360) % 360;

export function nextSpin(angle, random = Math.random) {
  const index = Math.floor(random() * PRIZES.length);
  const target = circle(-index * segment);
  return {
    angle: angle + 360 * 4 + circle(target - angle),
    prize: PRIZES[index],
  };
}
