import { App as McpApp } from "@modelcontextprotocol/ext-apps";
import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { offlineQuiz } from "../../src/trivia.js";
import { displayModes, gameIds } from "../catalog.mjs";
import type { GameId, Quiz } from "./ArcadeGame";
import App from "./App";
import type { DisplayMode } from "./PlayControls";

const embedded = window.parent !== window;
const bridge = embedded ? new McpApp(
  { name: "Catche", version: "2.0.0" },
  { availableDisplayModes: displayModes },
) : null;

function Catche() {
  const [mode, setMode] = useState<DisplayMode>(embedded ? "inline" : "fullscreen");
  const [modes, setModes] = useState<DisplayMode[]>([]);
  const [launch, setLaunch] = useState<{ game: GameId | "lobby" } | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!bridge) return;
    const updateContext = () => {
      const context = bridge.getHostContext();
      if (context?.displayMode) setMode(context.displayMode);
      setModes(context?.availableDisplayModes ?? []);
    };
    bridge.onhostcontextchanged = updateContext;
    bridge.ontoolresult = ({ structuredContent }) => {
      const game = structuredContent?.game;
      if (game === "lobby" || (typeof game === "string" && gameIds.includes(game))) {
        setLaunch({ game: game as GameId | "lobby" });
      }
    };
    bridge.connect().then(updateContext).catch(() => {
      setNotice("ChatGPT couldn’t connect to the arcade. You can still play the offline games.");
    });
  }, []);

  const changeMode = useCallback(async (requested: DisplayMode) => {
    if (!bridge) return;
    setNotice("");
    try {
      const { mode: applied } = await bridge.requestDisplayMode({ mode: requested });
      setMode(applied);
      if (requested === "pip" && applied !== "pip") {
        setNotice("Picture-in-picture is unavailable on this device.");
      }
    } catch {
      setNotice("ChatGPT couldn’t switch views. The game is still available here.");
    }
  }, []);

  const sendPrompt = useCallback(async (prompt: string) => {
    if (!bridge) return;
    setNotice("");
    try {
      const result = await bridge.sendMessage({ role: "user", content: [{ type: "text", text: prompt }] });
      if (result.isError) throw new Error("Host rejected the message.");
    } catch {
      setNotice("ChatGPT couldn’t send that prompt from Catche. You can paste it into the chat composer.");
    }
  }, []);

  const requestQuiz = useCallback(async (): Promise<Quiz> => {
    if (!bridge) return { source: "offline" as const, questions: offlineQuiz() };
    const result = await bridge.callServerTool({ name: "catche_quiz", arguments: {} });
    const quiz = result.structuredContent as Quiz | undefined;
    if (result.isError || !quiz || !Array.isArray(quiz.questions) || quiz.questions.length !== 5) {
      return { source: "offline" as const, questions: offlineQuiz() };
    }
    return quiz;
  }, []);

  return <App host={{ mode, modes, changeMode }} launch={launch} onPrompt={embedded ? sendPrompt : undefined}
    requestQuiz={requestQuiz} notice={notice} />;
}

createRoot(document.getElementById("root")!).render(<Catche />);
