export const HIT_LINE = 0.83;
export const JUMP_SECONDS = 0.8;

export function newRun() {
  return { lane: 1, jump: 0, distance: 0, stars: 0, incoming: 0.7, objects: [], ended: false };
}

export function jumpHeight(run) {
  return Math.sin(Math.PI * run.jump / JUMP_SECONDS);
}

export function moveCat(run, direction) {
  if (run.ended) return;
  if (direction === 'jump' && run.jump === 0) run.jump = JUMP_SECONDS;
  if (direction === 'left') run.lane = Math.max(0, run.lane - 1);
  if (direction === 'right') run.lane = Math.min(2, run.lane + 1);
}

export function advanceRun(run, seconds, random = Math.random) {
  if (run.ended) return;
  run.distance += seconds * 10;
  run.jump = Math.max(0, run.jump - seconds);
  run.incoming -= seconds;
  if (run.incoming <= 0) {
    const lane = Math.floor(random() * 3);
    const pickup = random() < 0.42;
    run.objects.push({ lane, depth: 0, pickup });
    if (!pickup && run.distance > 125 && random() < 0.28) {
      run.objects.push({ lane: (lane + 1 + Math.floor(random() * 2)) % 3, depth: 0, pickup: false });
    }
    run.incoming += Math.max(0.46, 1.0 - run.distance / 550);
  }

  const speed = Math.min(0.94, 0.42 + run.distance / 1050);
  for (const object of run.objects) {
    const before = object.depth;
    object.depth += seconds * speed;
    if (before >= HIT_LINE || object.depth < HIT_LINE || object.lane !== run.lane) continue;
    if (object.pickup) {
      run.stars += 1;
      object.collected = true;
    } else if (jumpHeight(run) < 0.34) {
      run.ended = true;
    }
  }
  run.objects = run.objects.filter((object) => !object.collected && object.depth < 1.13);
}

export function runScore(run) {
  return Math.min(1000000, Math.floor(run.distance) + run.stars * 15);
}
