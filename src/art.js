import { HIT_LINE, jumpHeight } from './runner.js';

function shape(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function ellipse(ctx, color, x, y, rx, ry = rx) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  ctx.fill();
}

function box(ctx, color, x, y, width, height, radius) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function sparkle(ctx, x, y, radius, color) {
  shape(ctx, color, [
    [x, y - radius], [x + radius * 0.28, y - radius * 0.27], [x + radius, y],
    [x + radius * 0.28, y + radius * 0.27], [x, y + radius],
    [x - radius * 0.28, y + radius * 0.27], [x - radius, y], [x - radius * 0.28, y - radius * 0.27],
  ]);
}

function cat(ctx, x, y, scale, stride = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#d58346';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(13, -6);
  ctx.quadraticCurveTo(31, -8, 31, -25);
  ctx.stroke();
  ellipse(ctx, '#e5a252', 0, -5, 18, 12);
  ellipse(ctx, '#ffda86', -11, 2 + stride, 7, 5);
  ellipse(ctx, '#ffda86', 11, 2 - stride, 7, 5);
  shape(ctx, '#f3b967', [[-22, -28], [-21, -51], [-6, -42], [6, -42], [21, -51], [22, -28]]);
  shape(ctx, '#e78e79', [[-18, -44], [-17, -34], [-10, -39]]);
  shape(ctx, '#e78e79', [[18, -44], [17, -34], [10, -39]]);
  box(ctx, '#fac36d', -23, -40, 46, 33, 14);
  shape(ctx, '#d8894b', [[-14, -39], [-6, -41], [-7, -32]]);
  shape(ctx, '#d8894b', [[-3, -42], [4, -42], [0, -33]]);
  shape(ctx, '#d8894b', [[7, -41], [15, -39], [8, -33]]);
  ellipse(ctx, '#ffdf9c', 0, -16, 17, 9);
  ellipse(ctx, '#4b3b2d', -9, -25, 2.6, 3.3);
  ellipse(ctx, '#4b3b2d', 9, -25, 2.6, 3.3);
  ellipse(ctx, '#ed927d', -15, -19, 3, 1.6);
  ellipse(ctx, '#ed927d', 15, -19, 3, 1.6);
  shape(ctx, '#8c5448', [[-3, -20], [3, -20], [0, -16]]);
  ctx.restore();
}

export function drawMascot(canvas) {
  const ctx = canvas.getContext('2d');
  ellipse(ctx, '#e0e9d3', 64, 65, 46);
  ellipse(ctx, '#c9d6bc', 64, 91, 27, 5);
  cat(ctx, 61, 91, 1.25);
  sparkle(ctx, 105, 31, 10, '#b48139');
  sparkle(ctx, 26, 37, 5, '#fff9e5');
  sparkle(ctx, 98, 86, 5, '#fff9e5');
}

const WIDTH = 320;
const HEIGHT = 210;
const HORIZON = 71;

function project(lane, depth) {
  return {
    x: WIDTH / 2 + (lane - 1) * (17 + depth * 73),
    y: HORIZON + depth ** 1.25 * (HEIGHT - HORIZON),
  };
}

function pathStrip(ctx, color, lane, start, end, width) {
  const near = project(lane, end);
  const far = project(lane, start);
  shape(ctx, color, [
    [far.x - width * (0.12 + start), far.y], [far.x + width * (0.12 + start), far.y],
    [near.x + width * (0.12 + end), near.y], [near.x - width * (0.12 + end), near.y],
  ]);
}

export function drawTrack(canvas, run) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#f6e4bb');
  sky.addColorStop(0.48, '#fbefcf');
  sky.addColorStop(0.49, '#a0b781');
  sky.addColorStop(1, '#779461');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ellipse(ctx, '#fff4cf', 253, 36, 24);
  ellipse(ctx, '#f8edce', 62, 62, 65, 20);
  ellipse(ctx, '#bdc99e', 27, 104, 100, 40);
  ellipse(ctx, '#b3c293', 306, 99, 92, 37);
  ellipse(ctx, '#95ac79', 27, 142, 83, 44);
  ellipse(ctx, '#95ac79', 308, 139, 75, 46);
  pathStrip(ctx, '#e8ceb0', 1, 0, 1.2, 123);
  pathStrip(ctx, '#e1bf9f', 1, 0, 1.2, 107);

  const scroll = run.distance * 0.025 / 10;
  for (let row = 0; row < 12; row += 1) {
    const depth = (row / 10 + scroll * 8) % 1.12;
    pathStrip(ctx, '#f6dfbb', 0.5, depth, depth + 0.042, 2);
    pathStrip(ctx, '#f6dfbb', 1.5, depth, depth + 0.042, 2);
  }

  for (const [x, y, size] of [[26, 139, 16], [281, 130, 12], [48, 174, 19], [296, 177, 22], [73, 119, 8], [251, 108, 7]]) {
    ellipse(ctx, '#65865c', x, y, size, size / 3);
    sparkle(ctx, x + 2, y - 4, size / 3, '#efe0a7');
  }

  const player = project(run.lane, HIT_LINE);
  ellipse(ctx, '#bc997d', player.x, player.y + 3, 17, 4);
  const drawPlayer = () => cat(ctx, player.x, player.y - jumpHeight(run) * 40, 0.79, Math.sin(run.distance) * 2);
  const visible = [...run.objects].sort((a, b) => a.depth - b.depth);
  let catDrawn = false;
  for (const object of visible) {
    if (object.depth > HIT_LINE && !catDrawn) {
      drawPlayer();
      catDrawn = true;
    }
    const { x, y } = project(object.lane, object.depth);
    const s = 0.23 + object.depth * 0.9;
    if (object.pickup) {
      ellipse(ctx, '#f8d372', x, y - 11 * s, 10 * s);
      sparkle(ctx, x, y - 11 * s, 7 * s, '#a26838');
    } else {
      box(ctx, '#a45f44', x - 15 * s, y - 18 * s, 30 * s, 18 * s, 3 * s);
      box(ctx, '#c98358', x - 15 * s, y - 21 * s, 30 * s, 6 * s, 2 * s);
      box(ctx, '#f4d198', x - 9 * s, y - 13 * s, 18 * s, 3 * s, 1 * s);
    }
  }
  if (!catDrawn) drawPlayer();
}
