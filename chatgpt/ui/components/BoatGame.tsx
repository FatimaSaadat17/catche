import { useEffect, useRef, useState } from "react";
import {
  advanceBoat,
  BOAT_Y,
  CARGO_TARGET,
  createBoatWorld,
  startBoatRound,
  steerBoat,
} from "../boat";
import { CHOICE_REWARD, designIngredients, type Result, type Wardrobe } from "../game";
import Mascot from "./Mascot";
import { CoinIcon } from "./MascotShop";

export default function BoatGame({
  step,
  completed,
  wardrobe,
  paused,
  onComplete,
  onBonus,
}: {
  step: number;
  completed: boolean;
  wardrobe: Wardrobe;
  paused: boolean;
  onComplete: (result: Result) => void;
  onBonus: (amount: number) => void;
}) {
  const [world] = useState(createBoatWorld);
  const [hud, setHud] = useState({ cargo: 0, streak: 0, coins: 0, speed: 1, automatic: false });
  const [feedback, setFeedback] = useState<{ text: string; type: string; key: number } | null>(
    null,
  );
  const field = useRef<HTMLDivElement>(null);
  const vessel = useRef<HTMLDivElement>(null);
  const sprites = useRef<(HTMLDivElement | null)[]>([]);
  const dimensions = useRef({ width: 600, height: 400 });
  const keys = useRef(new Set<string>());
  const callbacks = useRef({ onComplete, onBonus, paused });
  callbacks.current = { onComplete, onBonus, paused };
  const ingredient = designIngredients[step];

  useEffect(() => {
    if (!completed) startBoatRound(world, step);
  }, [step, completed, world]);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 1000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    const element = field.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => {
      dimensions.current = { width: entry.contentRect.width, height: entry.contentRect.height };
    });
    resize.observe(element);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let previous = 0;
    let lastHud = 0;
    const animate = (timestamp: number) => {
      const delta = previous ? (timestamp - previous) / 1000 : 0;
      previous = timestamp;
      if (!callbacks.current.paused && !document.hidden) {
        const { width, height } = dimensions.current;
        const left = keys.current.has("ArrowLeft") || keys.current.has("a");
        const right = keys.current.has("ArrowRight") || keys.current.has("d");
        const direction = Number(right) - Number(left);
        const events = advanceBoat(world, delta, {
          direction,
          catchRadius: Math.min(0.2, 53 / Math.max(1, width)),
          reducedMotion,
        });
        for (const event of events) {
          if (event.type === "round") {
            setFeedback({
              text: `Cargo complete! +${CHOICE_REWARD}`,
              type: "round",
              key: timestamp,
            });
            callbacks.current.onComplete(event.result);
          } else if (event.type === "coin") {
            callbacks.current.onBonus(event.amount);
            setFeedback({ text: `+${event.amount} pocket money`, type: "coin", key: timestamp });
          } else if (event.type === "rock") {
            setFeedback({ text: "A little bump. Keep sailing!", type: "rock", key: timestamp });
          } else {
            setFeedback({
              text:
                world.streak > 1
                  ? `${world.streak}× lovely little streak!`
                  : "A perfect little catch!",
              type: "supply",
              key: timestamp,
            });
          }
        }
        if (vessel.current) {
          vessel.current.style.visibility = "visible";
          const tilt = reducedMotion
            ? 0
            : Math.max(-7, Math.min(7, (world.targetX - world.boatX) * 40)) +
              Math.sin(world.elapsed * 2) * 1.5;
          const bob = reducedMotion ? 0 : Math.sin(world.elapsed * 3) * 3;
          vessel.current.style.transform = `translate3d(${world.boatX * width}px, ${BOAT_Y * height + bob}px, 0) translate(-50%, -70%) rotate(${tilt}deg)`;
        }
        world.entities.forEach((entity, index) => {
          const sprite = sprites.current[index];
          if (!sprite) return;
          sprite.style.visibility = entity.active ? "visible" : "hidden";
          sprite.style.transform = `translate3d(${entity.x * width}px, ${entity.y * height}px, 0) translate(-50%, -50%) rotate(${reducedMotion ? 0 : Math.sin(world.elapsed * 2 + index) * 8}deg)`;
        });
        if (timestamp - lastHud > 100 || events.length) {
          lastHud = timestamp;
          setHud({
            cargo: world.cargo,
            streak: world.streak,
            coins: world.coins,
            speed: world.speed,
            automatic: world.automatic,
          });
        }
      }
      frame = window.requestAnimationFrame(animate);
    };
    frame = window.requestAnimationFrame(animate);
    const clearKeys = () => keys.current.clear();
    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", clearKeys);
    return () => {
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("blur", clearKeys);
      document.removeEventListener("visibilitychange", clearKeys);
    };
  }, [world]);

  const steer = (clientX: number) => {
    if (completed || paused) return;
    const bounds = field.current?.getBoundingClientRect();
    if (bounds) steerBoat(world, (clientX - bounds.left) / bounds.width);
  };
  const difficulty =
    hud.speed < 1.17
      ? "Gentle current"
      : hud.speed < 1.48
        ? "A little breezy"
        : "Quick little current";

  return (
    <div className="boat-game">
      <div className="boat-river-header">
        <span className="boat-cargo-label" style={{ backgroundColor: ingredient.color }}>
          <span className="boat-mini-parcel" />
          {ingredient.label}
          <b>
            {hud.cargo}/{CARGO_TARGET}
          </b>
        </span>
        <span className="boat-current">
          <svg viewBox="0 0 24 18" aria-hidden="true">
            <path
              d="M2 4q3-4 6 0t6 0 6 0M2 10q3-4 6 0t6 0 6 0M2 16q3-4 6 0t6 0 6 0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          {difficulty}
          <i>
            <span style={{ width: `${Math.max(10, ((hud.speed - 0.8) / 1.05) * 100)}%` }} />
          </i>
        </span>
      </div>
      <div
        ref={field}
        className={`boat-river ${completed ? "is-celebrating" : ""}`}
        tabIndex={0}
        role="group"
        aria-label="Boat collection game. Move your pointer, drag, or use the left and right arrow keys to steer. Catch three design parcels per round and dodge pebbles. Your buddy takes over after five seconds of inactivity."
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture(event.pointerId);
          steer(event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" || event.buttons) steer(event.clientX);
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onKeyDown={(event) => {
          const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
          if (["ArrowLeft", "ArrowRight", "a", "d"].includes(key)) {
            event.preventDefault();
            keys.current.add(key);
          }
        }}
        onKeyUp={(event) =>
          keys.current.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
        }
        onBlur={() => keys.current.clear()}
      >
        <svg
          viewBox="0 0 720 400"
          preserveAspectRatio="none"
          className="river-scenery"
          aria-hidden="true"
        >
          <path d="M0 0h88c32 47-58 77-26 132s-41 81-62 57Z" fill="var(--color-mint)" />
          <path d="M720 163c-59-25-63 43-44 72s-26 46-6 87 18 48 50 40Z" fill="var(--color-mint)" />
          <path
            d="M0 18c48 16 17 48 41 65M702 209c-31 9 4 42-17 70"
            fill="none"
            stroke="#8BBBA5"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g fill="var(--color-butter)">
            <circle cx="32" cy="33" r="5" />
            <circle cx="45" cy="124" r="4" />
            <circle cx="704" cy="240" r="5" />
          </g>
          <g
            className="river-ripples"
            fill="none"
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
            opacity=".6"
          >
            <path d="M132 67q16 6 32 0m256 30q16 6 32 0M80 180q16 6 32 0m441-17q16 6 32 0M226 252q16 6 32 0m173 97q16 6 32 0M92 366q16 6 32 0" />
          </g>
          <g fill="none" stroke="#83B7BC" strokeWidth="2" strokeLinecap="round" opacity=".25">
            <path d="M213 112h27m-16 5h8m280 147h27m-16 5h8M119 309h27m-16 5h8" />
          </g>
        </svg>
        <span className="river-top-note handwritten">
          a little adventure
          <br />
          on the way to a big idea.
        </span>
        {world.entities.map((entity, index) => (
          <div
            key={index}
            ref={(node) => {
              sprites.current[index] = node;
            }}
            className={`river-drifter drifter-${entity.kind}`}
            aria-hidden="true"
          >
            {entity.kind === "supply" ? (
              <span className="river-parcel" style={{ backgroundColor: ingredient.color }}>
                <svg viewBox="0 0 30 30">
                  <rect x="5" y="5" width="20" height="20" rx="5" fill="#FFFFFF70" />
                  <path
                    d="M15 5v20M5 13h20"
                    fill="none"
                    stroke="#242424"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <b>{ingredient.label}</b>
              </span>
            ) : entity.kind === "coin" ? (
              <CoinIcon className="h-7 w-7" />
            ) : (
              <svg viewBox="0 0 42 35" className="river-rock">
                <path d="m5 18 6-11 13-4 13 14-4 14H10Z" fill="#9DADA9" />
                <path d="m11 7 7 9 19 1-13-14Z" fill="#BDCBC5" />
                <path d="m18 16-8 15h23l4-14Z" fill="#819795" />
              </svg>
            )}
          </div>
        ))}
        <div
          ref={vessel}
          className={`cat-boat ${feedback?.type === "rock" ? "boat-bump" : ""}`}
          aria-hidden="true"
        >
          <span className="boat-wake" />
          <Mascot
            mascot={wardrobe.mascot}
            accessory={wardrobe.accessory}
            mood={completed ? "proud" : "happy"}
            cheering={completed}
            className="boat-mascot"
          />
          <svg viewBox="0 0 120 40" className="boat-hull">
            <path d="M4 7q56 11 112 0l-16 25q-40 12-80 0Z" fill="var(--color-ink)" />
            <path
              d="M4 7q56 11 112 0"
              fill="none"
              stroke="#E7BF6E"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M28 25q32 6 64 0"
              fill="none"
              stroke="#E5E8F9"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        {feedback && (
          <div
            key={feedback.key}
            className={`boat-catch-feedback feedback-${feedback.type}`}
            role="status"
          >
            {feedback.text}
          </div>
        )}
        <div className="river-bottom-hud">
          <span className="boat-pilot-label">
            <i />
            {hud.automatic ? "Buddy at the helm" : "Your little adventure"}
          </span>
          {hud.streak > 1 && <strong>{hud.streak}× streak</strong>}
          <span>
            <CoinIcon className="h-4 w-4" />+{hud.coins}
          </span>
        </div>
        {paused && <div className="river-paused">Anchored for a little break.</div>}
      </div>
      <div className="boat-controls">
        <div className="boat-steer-buttons">
          <button
            onClick={() => steerBoat(world, world.targetX - 0.18)}
            disabled={completed}
            aria-label="Steer boat left"
          >
            ←
          </button>
          <button
            onClick={() => steerBoat(world, world.targetX + 0.18)}
            disabled={completed}
            aria-label="Steer boat right"
          >
            →
          </button>
          <span>
            Move, drag, or use arrow keys.
            <br />
            <b>Catch parcels. Pocket coins. Dodge pebbles.</b>
          </span>
        </div>
        <button
          className="boat-autopilot"
          disabled={completed}
          onClick={() => {
            if (hud.automatic) steerBoat(world, world.boatX);
            else world.forceAuto = true;
            keys.current.clear();
          }}
        >
          {hud.automatic ? "Take the wheel" : "Let buddy steer"}
          <span>↗</span>
        </button>
      </div>
      <p className="boat-hint">
        The current picks up with your streak. Miss a few? We’ll ease it back.
      </p>
    </div>
  );
}
