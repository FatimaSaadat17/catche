import { useRef } from "react";
import { gameIds, games } from "../catalog.mjs";
import type { GameId } from "./ArcadeGame";

export type DisplayMode = "inline" | "fullscreen" | "pip";

export type HostControls = {
  mode: DisplayMode;
  modes: DisplayMode[];
  changeMode: (mode: DisplayMode) => void;
};

export default function PlayControls({ host, onPlay, onHome, activeGame }: {
  host: HostControls;
  onPlay: (game: GameId) => void;
  onHome?: () => void;
  activeGame?: GameId;
}) {
  const menu = useRef<HTMLDetailsElement>(null);
  return (
    <nav className="native-controls" aria-label="Catche controls">
      {onHome && <button className="native-control" type="button" onClick={onHome}>← Playground</button>}
      <details className="native-game-menu" ref={menu}>
        <summary className="native-control">Games <span aria-hidden="true">⌄</span></summary>
        <div className="native-game-options">
          {gameIds.map((id) => (
            <button key={id} onClick={() => {
              menu.current!.open = false;
              onPlay(id as GameId);
            }} type="button" aria-current={activeGame === id ? "true" : undefined}>
              {games[id].title}
            </button>
          ))}
        </div>
      </details>
      {host.mode !== "pip" && host.modes.includes("pip") && (
        <button className="native-control" type="button" onClick={() => host.changeMode("pip")}>Float in chat</button>
      )}
      {host.mode !== "fullscreen" && host.modes.includes("fullscreen") && (
        <button className="native-control" type="button" onClick={() => host.changeMode("fullscreen")}>Full screen</button>
      )}
      {host.mode !== "inline" && host.modes.includes("inline") && (
        <button className="native-control" type="button" onClick={() => host.changeMode("inline")}>Back to chat</button>
      )}
    </nav>
  );
}
