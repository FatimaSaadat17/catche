import { useEffect, useRef } from "react";
import { mountQuiz, mountRunner, mountWheel } from "../../src/games.js";
import gameStyles from "../../src/panel.css";
import { games } from "../catalog.mjs";
import Mascot from "./components/Mascot";
import { CoinBalance } from "./components/MascotShop";
import type { Wardrobe } from "./game";

export type ArcadeGameId = "runner" | "quiz" | "wheel";
export type GameId = ArcadeGameId | "river" | "assembly";
export type Quiz = {
  source: "online" | "offline";
  questions: { prompt: string; correct: string; options: string[] }[];
};

type Props = {
  game: ArcadeGameId;
  wardrobe: Wardrobe;
  onEarn: (coins: number) => void;
  onPlay: (game: GameId) => void;
  onShop: () => void;
  requestQuiz: () => Promise<Quiz>;
  paused: boolean;
};

export default function ArcadeGame({ game, wardrobe, onEarn, onPlay, onShop, requestQuiz, paused }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const controls = useRef<{ pause?: () => void; dispose?: () => void }>(null);

  useEffect(() => {
    const element = frame.current!;
    const shadow = element.shadowRoot ?? element.attachShadow({ mode: "open" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`${gameStyles}
      :host {
        all: revert;
        display: block;
        color: #191919;
        font: 14px/1.4 Inter, system-ui, sans-serif;
        --green: #303b2b;
        --sage: #e8eadf;
        --line: #e0e0d5;
        --muted: #545e50;
      }
      .track { max-width: 480px; margin-inline: auto; }
      @media (max-width: 520px) {
        .track { max-width: 300px; }
        .game-hud, .runner-controls { margin-block: 4px; }
        .game-help { margin-top: 5px; }
        .wheel-stage { width: min(160px, 100%); }
      }`);
    shadow.adoptedStyleSheets = [sheet];
    const area = document.createElement("div");
    shadow.replaceChildren(area);
    const reward = ({ stars }: { stars?: number }) => {
      if (stars) onEarn(stars);
    };
    const view = game === "runner"
      ? mountRunner(area, reward)
      : game === "quiz"
        ? mountQuiz(area, requestQuiz, reward)
        : mountWheel(area, reward, onPlay);
    controls.current = view;
    const pause = () => { if (document.hidden) controls.current?.pause?.(); };
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      controls.current = null;
      view.dispose?.();
      shadow.replaceChildren();
    };
  }, [game, onEarn, onPlay, requestQuiz]);

  useEffect(() => { if (paused) controls.current?.pause?.(); }, [paused]);

  return (
    <main className="studio-canvas studio-build arcade-studio flex min-h-screen bg-paper text-ink">
      <aside className="build-sidebar arcade-sidebar flex w-[27%] min-w-[214px] max-w-[340px] shrink-0 flex-col p-6">
        <div className="project-note rounded-[24px] p-5">
          <p className="text-[10px] font-black uppercase tracking-[0.12em]">Take a little adventure</p>
          <p className="mt-3 text-[15px] font-bold leading-6">{games[game].description}</p>
        </div>
        <button className="buddy-shop-link mt-auto" onClick={onShop} type="button">
          <Mascot mascot={wardrobe.mascot} accessory={wardrobe.accessory} className="h-14 w-14 shrink-0" />
          <strong className="text-xs font-black">Visit the mascot shop</strong>
          <span aria-hidden="true">↗</span>
        </button>
      </aside>
      <section className="studio-stage flex flex-1 items-center justify-center p-5 md:p-10">
        <div className="ingredients-card arcade-card w-full max-w-[650px] rounded-[36px] bg-white p-5 md:p-7">
          <div className="arcade-game-title mb-4 flex items-center justify-between gap-3">
            <h1 className="ingredients-title font-black tracking-[-0.045em]">{games[game].title}</h1>
            <CoinBalance coins={wardrobe.coins} onClick={onShop} />
          </div>
          <div ref={frame} />
        </div>
      </section>
    </main>
  );
}
