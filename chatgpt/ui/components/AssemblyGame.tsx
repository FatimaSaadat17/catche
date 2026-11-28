import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  assemblyReducer,
  AUTO_PLACE_MS,
  DELIVERY_REWARD,
  defaultLayout,
  initialAssembly,
  websitePieces,
  type Result,
  type DashboardBlock,
  type Wardrobe,
} from "../game";
import Mascot from "./Mascot";
import { WebsitePiece } from "./CoffeeDashboard";
import { CoinBalance, CoinIcon } from "./MascotShop";
import BlockLayoutBoard from "./BlockLayoutBoard";

type Route = { fromX: number; fromY: number; toX: number; toY: number };
const emptyRoute: Route = { fromX: 20, fromY: 450, toX: 160, toY: 80 };

export default function AssemblyGame({
  wardrobe,
  onEarn,
  onProgress,
  onDone,
  onShop,
  layout,
  onLayoutChange,
}: {
  wardrobe: Wardrobe;
  onEarn: (amount: number) => void;
  onProgress: (results: Result[]) => void;
  onDone: (results: Result[]) => void;
  onShop: () => void;
  layout: DashboardBlock[];
  onLayoutChange: (layout: DashboardBlock[]) => void;
}) {
  const [state, dispatch] = useReducer(assemblyReducer, initialAssembly);
  const [seconds, setSeconds] = useState(5);
  const [activity, setActivity] = useState(0);
  const [route, setRoute] = useState<Route>(emptyRoute);
  const [drag, setDrag] = useState<{ x: number; y: number; over: boolean } | null>(null);
  const [hint, setHint] = useState("");
  const [arranging, setArranging] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [autoOpen, setAutoOpen] = useState(8);
  const stage = useRef<HTMLDivElement>(null);
  const home = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const deliveryLocked = useRef(false);
  const current = websitePieces[state.index];
  const moving = state.phase !== "idle" && !arranging;

  const deliver = useCallback((result: Result) => {
    if (deliveryLocked.current) return;
    deliveryLocked.current = true;
    const bounds = stage.current?.getBoundingClientRect();
    const origin = home.current?.getBoundingClientRect();
    const destination = target.current?.getBoundingClientRect();
    if (bounds && origin && destination) {
      setRoute({
        fromX: origin.left - bounds.left,
        fromY: origin.top - bounds.top,
        toX: destination.left - bounds.left + destination.width / 2 - 48,
        toY: destination.top - bounds.top + destination.height / 2 - 35,
      });
    }
    pointer.current = null;
    setDrag(null);
    setHint("");
    dispatch({ type: "deliver", result });
  }, []);

  useEffect(() => {
    if (state.phase !== "idle") return;
    setSeconds(5);
    const countdown = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    const autopilot = window.setTimeout(() => deliver("solo"), AUTO_PLACE_MS);
    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(autopilot);
    };
  }, [state.index, state.phase, activity, deliver]);

  useEffect(() => {
    if (state.phase !== "carrying") return;
    const arrival = window.setTimeout(() => {
      const next = [...state.results, state.result!];
      dispatch({ type: "arrive" });
      onEarn(DELIVERY_REWARD);
      onProgress(next);
    }, 1200);
    return () => window.clearTimeout(arrival);
  }, [state.phase, state.results, state.result, onEarn, onProgress]);

  useEffect(() => {
    if (state.phase !== "celebrating") return;
    const next = window.setTimeout(() => {
      if (state.index === websitePieces.length - 1) setArranging(true);
      else {
        deliveryLocked.current = false;
        dispatch({ type: "next" });
      }
    }, 1100);
    return () => window.clearTimeout(next);
  }, [state.phase, state.index, state.results]);

  useEffect(() => {
    if (!arranging || customizing) return;
    const countdown = window.setInterval(
      () => setAutoOpen((value) => Math.max(0, value - 1)),
      1000,
    );
    const open = window.setTimeout(() => onDone(state.results), 8000);
    return () => {
      window.clearInterval(countdown);
      window.clearTimeout(open);
    };
  }, [arranging, customizing, onDone, state.results]);

  const isOverTarget = (x: number, y: number) => {
    const bounds = target.current?.getBoundingClientRect();
    return Boolean(
      bounds && x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom,
    );
  };

  const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (moving || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { x: event.clientX, y: event.clientY, moved: false };
    setActivity((value) => value + 1);
  };

  const pointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!pointer.current || moving) return;
    if (Math.hypot(event.clientX - pointer.current.x, event.clientY - pointer.current.y) > 6)
      pointer.current.moved = true;
    if (pointer.current.moved)
      setDrag({
        x: event.clientX,
        y: event.clientY,
        over: isOverTarget(event.clientX, event.clientY),
      });
  };

  const pointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = pointer.current;
    pointer.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (!gesture || moving) return;
    if (!gesture.moved || isOverTarget(event.clientX, event.clientY)) deliver("teamwork");
    else setHint("A little closer! Drop it in the matching colored space, or just tap the block.");
  };

  const routeStyle = {
    "--from-x": `${route.fromX}px`,
    "--from-y": `${route.fromY}px`,
    "--to-x": `${route.toX}px`,
    "--to-y": `${route.toY}px`,
    "--mid-x": `${(route.fromX + route.toX) / 2}px`,
    "--mid-y": `${Math.min(route.fromY, route.toY) - 40}px`,
  } as CSSProperties;

  return (
    <section className="assembly-section">
      <div className="assembly-intro">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="game-label">Game 02 / 02</span>
            <span className="text-[9px] font-bold opacity-50">The block playground</span>
          </div>
          <h1>
            {arranging ? "Move things." : "A place for"}
            <br />
            <span>{arranging ? "Make it yours." : "everything."}</span>
          </h1>
          <p>
            {arranging
              ? "Swap sections. Stretch the chart. Find your favorite fit. This is your actual website."
              : "Deliver four real pieces, then swap, stretch, and snap them into your own layout."}
          </p>
        </div>
        <CoinBalance coins={wardrobe.coins} onClick={onShop} />
      </div>

      <div className="assembly-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2 text-[10px] font-black">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#191919] text-[#F6F4EC]">
              {state.results.length}
            </span>
            of 4 pieces home
          </div>
          <span className="auto-buddy">
            <span />
            {arranging ? "Layout playground" : "Auto-buddy on"}{" "}
            <span className="opacity-40">/</span>{" "}
            {arranging ? "no wrong answers" : "play or sit back"}
          </span>
        </div>

        <div
          ref={stage}
          className={`workshop-stage ${arranging ? "is-arranging" : "is-delivering"}`}
        >
          <div className="workshop-browser">
            <div className="workshop-chrome">
              <div className="flex gap-1.5" aria-hidden="true">
                <i className="bg-coral" />
                <i className="bg-butter" />
                <i className="bg-mint" />
              </div>
              <span>northstar.coffee / dashboard</span>
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
                <path
                  d="M3 6V3h3m4 0h3v3m0 4v3h-3m-4 0H3v-3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            {arranging ? (
              <div className="assembly-arrange-canvas">
                <BlockLayoutBoard
                  compact
                  layout={layout}
                  onChange={onLayoutChange}
                  onActivity={() => setCustomizing(true)}
                  renderPiece={(id, compact) => <WebsitePiece id={id} compact={compact} />}
                />
              </div>
            ) : (
              <div className="workshop-canvas">
                {websitePieces.map((piece, index) => {
                  const placed = index < state.results.length;
                  const active = index === state.index && !placed;
                  return (
                    <div
                      key={piece.id}
                      ref={active ? target : undefined}
                      className={`assembly-slot slot-${piece.id} ${placed ? "is-placed" : ""} ${active ? "is-current" : ""} ${active && drag?.over ? "is-drag-over" : ""}`}
                      style={{ "--piece-color": piece.color } as CSSProperties}
                      role={active && !moving ? "button" : undefined}
                      tabIndex={active && !moving ? 0 : undefined}
                      aria-label={
                        active
                          ? `Place ${piece.label} here`
                          : placed
                            ? `${piece.label}, placed`
                            : `${piece.label}, coming next`
                      }
                      onClick={() => {
                        if (active && !moving) deliver("teamwork");
                      }}
                      onKeyDown={(event) => {
                        if (active && !moving && (event.key === "Enter" || event.key === " ")) {
                          event.preventDefault();
                          deliver("teamwork");
                        }
                      }}
                    >
                      {placed ? (
                        <div className="piece-landed">
                          <WebsitePiece id={piece.id} compact />
                        </div>
                      ) : (
                        <div className="slot-placeholder">
                          <span className="slot-number">{String(index + 1).padStart(2, "0")}</span>
                          <strong>{piece.label}</strong>
                          <span>
                            {active
                              ? moving
                                ? "Special delivery…"
                                : drag
                                  ? "Right here!"
                                  : "Drop it here"
                              : "Coming together soon"}
                          </span>
                          {active && !moving && (
                            <svg
                              viewBox="0 0 20 20"
                              className="mt-1 h-4 w-4"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="M10 3v12m-4-4 4 4 4-4"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {!arranging && (
            <div className="delivery-tray">
              <div className="delivery-buddy">
                <div className="buddy-speech">
                  {state.phase === "celebrating"
                    ? "Home sweet home!"
                    : moving
                      ? "Coming through!"
                      : seconds <= 1
                        ? "Leave it to me!"
                        : "You point. I carry."}
                </div>
                <div ref={home} className={`buddy-home ${moving ? "is-away" : ""}`}>
                  <Mascot
                    mascot={wardrobe.mascot}
                    accessory={wardrobe.accessory}
                    className="h-[100px] w-[100px]"
                  />
                </div>
              </div>
              <div className="delivery-pickup">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="eyebrow">
                    Next delivery <span className="opacity-40">/ 0{state.index + 1}</span>
                  </p>
                  <span className="flex items-center gap-1 text-[10px] font-black">
                    <CoinIcon className="h-4 w-4" />+{DELIVERY_REWARD}
                  </span>
                </div>
                <button
                  className={`component-pickup ${drag ? "is-dragging" : ""}`}
                  style={{ backgroundColor: current.color }}
                  disabled={moving}
                  aria-label={`Drag or click to deliver ${current.label}`}
                  onPointerDown={pointerDown}
                  onPointerMove={pointerMove}
                  onPointerUp={pointerUp}
                  onPointerCancel={() => {
                    pointer.current = null;
                    setDrag(null);
                  }}
                  onClick={(event) => {
                    if (event.detail === 0) deliver("teamwork");
                  }}
                >
                  <div className="component-preview" aria-hidden="true" inert>
                    <WebsitePiece id={current.id} compact />
                  </div>
                  <div className="component-pickup-label">
                    <span>
                      <strong>{current.label}</strong>
                      <span>{moving ? "Your buddy is on it" : "Drag me, or give me a tap"}</span>
                    </span>
                    <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" aria-hidden="true">
                      <path
                        d="M7 4h1m4 0h1M7 10h1m4 0h1M7 16h1m4 0h1"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </button>
              </div>
            </div>
          )}

          {moving && (
            <div
              key={`${state.index}-${state.phase}`}
              className={`courier ${state.phase === "carrying" ? "courier-delivering" : "courier-returning"}`}
              style={routeStyle}
              aria-hidden="true"
            >
              {state.phase === "carrying" && (
                <div className="courier-package" style={{ backgroundColor: current.color }}>
                  <div inert>
                    <WebsitePiece id={current.id} compact />
                  </div>
                </div>
              )}
              <Mascot
                mascot={wardrobe.mascot}
                accessory={wardrobe.accessory}
                mood={state.phase === "celebrating" ? "proud" : "happy"}
                className="h-[100px] w-[100px]"
              />
            </div>
          )}
          {state.phase === "carrying" &&
            [0.25, 0.55, 0.8].map((position, index) => (
              <span
                key={index}
                className="delivery-coin"
                style={{
                  left: route.fromX + (route.toX - route.fromX) * position + 40,
                  top: route.fromY + (route.toY - route.fromY) * position,
                  animationDelay: `${250 + index * 260}ms`,
                }}
              >
                <CoinIcon className="h-7 w-7" />
              </span>
            ))}
          {!arranging && state.phase === "celebrating" && (
            <div className="delivery-reward" style={{ left: route.toX + 30, top: route.toY - 30 }}>
              <CoinIcon />+{DELIVERY_REWARD}
            </div>
          )}
        </div>

        <div className="delivery-status" role="status" aria-live="polite">
          <span>
            {arranging
              ? "Every swap and size change stays in your finished website."
              : hint ||
                (state.phase === "celebrating"
                  ? `${current.label} delivered. ${DELIVERY_REWARD} coins collected!`
                  : moving
                    ? `${state.result === "solo" ? "Your buddy has this." : "Nice teamwork!"} A little lift, a perfect fit.`
                    : "No rush. Your buddy can handle every piece.")}
          </span>
          <strong>
            {arranging
              ? "ALL YOURS"
              : state.phase === "idle"
                ? `Auto-place in ${seconds}s`
                : state.result === "teamwork"
                  ? "TEAMWORK"
                  : "SOLO"}
          </strong>
        </div>
        {!arranging && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E8E4D8]" aria-hidden="true">
            <div
              key={`${state.index}-${activity}-${state.phase}`}
              className={`h-full rounded-full bg-indigo ${state.phase === "idle" ? "warm-progress" : "w-full"}`}
            />
          </div>
        )}
        {arranging && (
          <div className="assembly-ready-panel">
            <div>
              <span className="eyebrow">FOUR PIECES. ENDLESS LITTLE POSSIBILITIES.</span>
              <h2>Looks good. Feels like you.</h2>
              <p>
                {customizing
                  ? "Take your time. Open your website whenever it feels right."
                  : `Your buddy opens the website in ${autoOpen}s. Touch a block to keep playing.`}
              </p>
            </div>
            <div className="assembly-ready-actions">
              <button className="studio-primary" onClick={() => onDone(state.results)}>
                View my website<span className="button-arrow">↗</span>
              </button>
              <button
                className="arrange-secondary"
                onClick={() => {
                  setCustomizing(true);
                  if (customizing) onLayoutChange(defaultLayout);
                }}
              >
                {customizing ? "Reset layout" : "Keep playing"}
              </button>
            </div>
          </div>
        )}
        <div className="assembly-progress">
          {websitePieces.map((piece, index) => (
            <span
              key={piece.id}
              style={{ backgroundColor: index <= state.index ? piece.color : "#E8E4D8" }}
            >
              <span>{index < state.results.length ? "✓" : `0${index + 1}`}</span>
              {["Welcome", "The stats", "The chart", "Top roast"][index]}
              {state.results[index] && <b>{state.results[index]}</b>}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-5 text-center text-[10px] font-semibold opacity-50">
        A little play while the big idea comes together.
      </p>
      {drag && (
        <div
          className="dragged-piece"
          style={{ left: drag.x, top: drag.y, backgroundColor: current.color }}
          aria-hidden="true"
        >
          <div inert>
            <WebsitePiece id={current.id} compact />
          </div>
          <strong>{current.label}</strong>
        </div>
      )}
    </section>
  );
}
