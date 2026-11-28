import { useCallback, useEffect, useReducer, useRef, useState, type ComponentProps } from "react";
import ArcadeGame, { type ArcadeGameId, type GameId } from "./ArcadeGame";
import PlayControls, { type HostControls } from "./PlayControls";
import { readSavedWardrobe, saveWardrobe } from "./preferences";
import { games } from "../catalog.mjs";
import AssemblyGame from "./components/AssemblyGame";
import BoatGame from "./components/BoatGame";
import Landing from "./components/ChatLanding";
import Dashboard from "./components/CoffeeDashboard";
import Mascot from "./components/Mascot";
import MascotShop, { CoinBalance, CoinIcon } from "./components/MascotShop";
import {
  CHOICE_REWARD,
  DELIVERY_REWARD,
  defaultLayout,
  designIngredients as blocks,
  initialWardrobe,
  mascotItems,
  wardrobeReducer,
  websitePieces,
  type Result,
  type DashboardBlock,
  type ShopItem,
  type Wardrobe,
} from "./game";

type Screen = "landing" | "building" | "assembling" | "payoff" | "arcade";

const prompts = [
  ["Data dashboard", "SaaS analytics dashboard for a coffee roastery"],
  ["Onboarding flow", "Playful onboarding flow for a creative studio"],
  ["Gradient gallery", "A colorful curated gradient gallery"],
];

function MakeMark() {
  return (
    <div className="flex items-center gap-2.5 text-sm font-black tracking-[-0.03em]">
      <span className="grid h-7 w-7 rotate-[-6deg] place-items-center rounded-[9px] bg-[#5EC269] text-[12px] text-[#191919] shadow-[2px_3px_0_#191919]">
        M
      </span>
      Catche
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden="true">
      <path
        d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProgressPills({ step, results }: { step: number; results: Result[] }) {
  return (
    <div className="ingredient-progress mt-4 grid gap-2">
      {blocks.map((item, index) => {
        const result = results[index];
        const active = index === step && !result;
        return (
          <div
            key={item.label}
            style={{ backgroundColor: result || active ? item.color : "#E8E4D8" }}
            className={`flex min-h-12 items-center gap-3 rounded-full px-4 transition-all duration-500 ${active ? "translate-x-1" : ""}`}
          >
            <span
              className={`grid h-7 w-7 place-items-center rounded-full text-xs font-black ${result ? "bg-[#191919] text-[#F6F4EC]" : "bg-white/70"}`}
            >
              {result ? "✓" : index + 1}
            </span>
            <span className="flex-1 text-xs font-black">{item.step}</span>
            {result && (
              <span className="rounded-full bg-[#191919] px-2.5 py-1 text-[8px] font-black tracking-[0.1em] text-[#F6F4EC]">
                {result.toUpperCase()}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function BuildSidebar({
  prompt,
  step,
  results,
  onReplay,
  wardrobe,
  onShop,
  phase = "ingredients",
}: {
  prompt: string;
  step: number;
  results: Result[];
  onReplay: () => void;
  wardrobe: Wardrobe;
  onShop: () => void;
  phase?: "ingredients" | "assembly";
}) {
  const entries =
    phase === "ingredients"
      ? blocks.map((item) => ({
          label: item.label,
          color: item.color,
          step: item.step,
          log: item.log,
        }))
      : websitePieces.map((item) => ({
          label: item.id,
          color: item.color,
          step: item.label,
          log: `Placing ${item.label.toLowerCase()}`,
        }));
  const buddy = mascotItems.find((item) => item.id === wardrobe.mascot)!;
  return (
    <aside className="build-sidebar flex w-full shrink-0 flex-col md:w-[27%] md:min-w-[260px] md:max-w-[340px]">
      <div className="flex h-20 items-center px-6">
        <MakeMark />
      </div>
      <div className="flex-1 p-5 md:p-6">
        <div className="project-note rounded-[24px] p-5">
          <p className="text-[10px] font-black uppercase tracking-[0.12em]">
            A LITTLE IDEA IN THE MAKING
          </p>
          <p className="mt-3 text-[15px] font-bold leading-6">{prompt}</p>
        </div>
        <div className="mt-6 flex gap-2" aria-label="Build rounds">
          <span className={`round-pill ${phase === "ingredients" ? "is-active" : ""}`}>
            {phase === "assembly" ? "✓" : "01"} River run
          </span>
          <span className={`round-pill ${phase === "assembly" ? "is-active" : ""}`}>
            02 Assembly
          </span>
        </div>
        <div className="mt-8">
          <p className="mb-5 text-[10px] font-black uppercase tracking-[0.14em]">
            Behind the scenes
          </p>
          <div className="space-y-5">
            {entries.slice(0, Math.min(step + 1, 4)).map((item, index) => (
              <div key={item.label} className="flex gap-3">
                <span
                  style={{ backgroundColor: item.color }}
                  className="mt-1 h-3 w-3 shrink-0 rounded-full"
                />
                <div>
                  <p className="text-xs font-black">{results[index] ? item.step : item.log}</p>
                  <p className="mt-1 text-[10px] font-semibold opacity-60">
                    {results[index]
                      ? `${results[index] === "solo" ? "Buddy-powered" : "Made together"} · +${phase === "ingredients" ? CHOICE_REWARD : DELIVERY_REWARD} coins`
                      : "In progress..."}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="p-5">
        <button onClick={onShop} className="buddy-shop-link">
          <Mascot
            mascot={wardrobe.mascot}
            accessory={wardrobe.accessory}
            className="h-14 w-14 shrink-0"
          />
          <span className="flex-1 text-left">
            <strong className="block text-xs font-black">{buddy.name}’s little shop</strong>
            <span className="mt-1 block text-[10px] font-semibold opacity-60">
              New buddies. Fresh little fits.
            </span>
          </span>
          <Arrow />
        </button>
        <button
          onClick={onReplay}
          className="mt-4 w-full rounded-full bg-[#191919] py-3.5 text-xs font-black text-[#F6F4EC] transition hover:-translate-y-0.5 hover:shadow-[0_4px_0_rgba(25,25,25,.25)]"
        >
          Replay this round
        </button>
      </div>
    </aside>
  );
}

function Building({
  prompt,
  onDone,
  wardrobe,
  onEarn,
  onShop,
  paused,
}: {
  prompt: string;
  onDone: (results: Result[]) => void;
  wardrobe: Wardrobe;
  onEarn: (amount: number) => void;
  onShop: () => void;
  paused: boolean;
}) {
  const [step, setStep] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [completed, setCompleted] = useState(false);
  const [run, setRun] = useState(0);
  const finished = useRef(false);

  const finish = useCallback(
    (result: Result) => {
      if (finished.current) return;
      finished.current = true;
      setCompleted(true);
      setResults((value) => [...value, result]);
      onEarn(CHOICE_REWARD);
    },
    [onEarn],
  );

  useEffect(() => {
    if (!completed) return;
    const transition = window.setTimeout(() => {
      if (step === blocks.length - 1) onDone(results);
      else {
        finished.current = false;
        setStep((value) => value + 1);
        setCompleted(false);
      }
    }, 1100);
    return () => window.clearTimeout(transition);
  }, [completed, step, results, onDone]);

  const replay = () => {
    finished.current = false;
    setStep(0);
    setResults([]);
    setCompleted(false);
    setRun((value) => value + 1);
  };

  return (
    <main className="studio-canvas studio-build flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <BuildSidebar
        prompt={prompt}
        step={step}
        results={results}
        onReplay={replay}
        wardrobe={wardrobe}
        onShop={onShop}
      />
      <section className="studio-stage flex min-h-[720px] flex-1 items-center justify-center p-5 md:p-10">
        <div className="ingredients-card boat-game-card w-full max-w-[750px] rounded-[36px] bg-white p-4 md:p-7">
          <div className="mb-5 flex items-center justify-between px-2">
            <span className="game-label">Game 01 / 02</span>
            <CoinBalance coins={wardrobe.coins} onClick={onShop} />
          </div>
          <div className="mb-4 flex items-center justify-between gap-3 px-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.14em]">
                THE LITTLE RIVER RUN
              </p>
              <h2 className="ingredients-title mt-1 font-black tracking-[-0.045em]">
                Small boat. Big ideas.
              </h2>
            </div>
            <div className="grid h-11 w-11 place-items-center rounded-full bg-[#191919] text-xs font-black text-[#F6F4EC]">
              {step + 1}/4
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#E8E4D8]">
            <div
              style={{ width: `${(results.length / blocks.length) * 100}%` }}
              className="h-full rounded-full bg-indigo transition-[width] duration-500"
            />
          </div>
          <div className="mt-4">
            <BoatGame
              key={run}
              step={step}
              completed={completed}
              onComplete={finish}
              onBonus={onEarn}
              wardrobe={wardrobe}
              paused={paused}
            />
          </div>
          <ProgressPills step={step} results={results} />
          <p className="mt-4 text-center text-[10px] font-semibold opacity-50">
            Up next: help your buddy put the actual website together.
          </p>
        </div>
      </section>
    </main>
  );
}

function Payoff({
  results,
  onStartOver,
  wardrobe,
  onShop,
  layout,
  onLayoutChange,
  earned,
}: {
  results: Result[];
  onStartOver: () => void;
  wardrobe: Wardrobe;
  onShop: () => void;
  layout: DashboardBlock[];
  onLayoutChange: (layout: DashboardBlock[]) => void;
  earned: number;
}) {
  const teamwork = results.filter((result) => result === "teamwork").length;
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReveal(true), 1400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="studio-canvas flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <aside className="payoff-sidebar flex w-full shrink-0 flex-col md:w-[27%] md:min-w-[260px] md:max-w-[340px]">
        <div className="flex h-20 items-center px-6">
          <MakeMark />
        </div>
        <div className="flex-1 p-6">
          <div className="rounded-[26px] bg-white/80 p-5">
            <span className="rounded-full bg-mint px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.12em]">
              Playground layout
            </span>
            <h2 className="mt-5 text-3xl font-black leading-[.95] tracking-[-0.05em]">
              Little pieces.
              <br />
              Big, lovely idea.
            </h2>
            <p className="mt-4 text-xs font-bold leading-5">
              You teamed up on {teamwork} of {results.length} moments. Your buddy took care of the
              rest.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs font-black">
              <CoinIcon />
              {earned} coins earned this build
            </div>
          </div>
          <button onClick={onShop} className="buddy-shop-link mt-5">
            <Mascot
              mascot={wardrobe.mascot}
              accessory={wardrobe.accessory}
              className="h-14 w-14 shrink-0"
            />
            <span className="flex-1 text-left">
              <strong className="block text-xs font-black">Treat your teammate</strong>
              <span className="mt-1 block text-[10px] font-semibold opacity-60">
                Visit the mascot shop
              </span>
            </span>
            <Arrow />
          </button>
          <div className="mt-5">
            <CoinBalance coins={wardrobe.coins} onClick={onShop} />
          </div>
        </div>
        <div className="p-5">
          <button
            onClick={onStartOver}
            className="w-full rounded-full bg-[#191919] py-3.5 text-xs font-black text-[#F6F4EC] transition hover:-translate-y-0.5"
          >
            Start something new
          </button>
        </div>
      </aside>
      <section className="studio-stage relative flex min-h-[720px] flex-1 items-center justify-center overflow-hidden p-5 md:p-9">
        {!reveal && (
          <div className="payoff-mascot absolute z-10 flex w-[min(420px,calc(100%-40px))] flex-col items-center rounded-[36px] bg-butter px-8 py-7">
            <Mascot mascot={wardrobe.mascot} accessory={wardrobe.accessory} mood="proud" cheering />
            <h2 className="-mt-2 text-3xl font-black tracking-[-0.05em]">Built together!</h2>
            <p className="mt-2 text-xs font-bold">Take a look at your practice layout.</p>
          </div>
        )}
        {reveal && <Dashboard layout={layout} onLayoutChange={onLayoutChange} />}
      </section>
    </main>
  );
}

export default function App({ host, launch, onPrompt, requestQuiz, notice }: {
  host: HostControls;
  launch: { game: GameId | "lobby" } | null;
  onPrompt?: (prompt: string) => void;
  requestQuiz: ComponentProps<typeof ArcadeGame>["requestQuiz"];
  notice?: string;
}) {
  const [screen, setScreen] = useState<Screen>("landing");
  const [prompt, setPrompt] = useState(prompts[0][1]);
  const [results, setResults] = useState<Result[]>([]);
  const [assemblyResults, setAssemblyResults] = useState<Result[]>([]);
  const [assemblyRun, setAssemblyRun] = useState(0);
  const [wardrobe, dispatch] = useReducer(wardrobeReducer, initialWardrobe, readSavedWardrobe);
  const [shopOpen, setShopOpen] = useState(false);
  const [layout, setLayout] = useState<DashboardBlock[]>(defaultLayout);
  const [earned, setEarned] = useState(0);
  const [arcadeGame, setArcadeGame] = useState<ArcadeGameId>("runner");
  const [riverRun, setRiverRun] = useState(0);
  useEffect(() => saveWardrobe(wardrobe), [wardrobe]);
  const earn = useCallback((amount: number) => {
    dispatch({ type: "earn", amount });
    setEarned((value) => value + amount);
  }, []);
  const openShop = useCallback(() => setShopOpen(true), []);
  const finishIngredients = useCallback((value: Result[]) => {
    setResults(value);
    setAssemblyResults([]);
    setScreen("assembling");
  }, []);
  const finishAssembly = useCallback((value: Result[]) => {
    setAssemblyResults(value);
    setScreen("payoff");
  }, []);
  const selectShopItem = useCallback((item: ShopItem) => dispatch({ type: "select", item }), []);
  const showLanding = useCallback(() => setScreen("landing"), []);
  const startGame = useCallback((game: GameId, idea?: string) => {
    setPrompt(idea ?? games[game].title);
    setResults([]);
    setAssemblyResults([]);
    setLayout(defaultLayout);
    setEarned(0);
    if (game === "river") {
      setRiverRun((value) => value + 1);
      setScreen("building");
    } else if (game === "assembly") {
      setAssemblyRun((value) => value + 1);
      setScreen("assembling");
    } else {
      setArcadeGame(game);
      setScreen("arcade");
    }
  }, []);
  useEffect(() => {
    if (!launch) return;
    if (launch.game === "lobby") showLanding();
    else startGame(launch.game);
  }, [launch, showLanding, startGame]);

  const activeGame = screen === "arcade" ? arcadeGame : screen === "building" ? "river" :
    screen === "assembling" ? "assembly" : undefined;

  return (
    <div className="native-app" data-mode={host.mode}>
      {screen !== "landing" && (
        <header className="native-playbar">
          <strong className="text-xs">Catche</strong>
          <PlayControls host={host} onPlay={startGame} onHome={showLanding} activeGame={activeGame} />
        </header>
      )}
      {notice && <p className="native-notice" role="status">{notice}</p>}
      {screen === "landing" && (
        <Landing
          prompts={prompts}
          wardrobe={wardrobe}
          onShop={openShop}
          onPlay={() => startGame("river")}
          controls={<PlayControls host={host} onPlay={startGame} />}
          sendToChat={Boolean(onPrompt)}
          onStart={(value) => {
            startGame("river", value);
            onPrompt?.(value);
          }}
        />
      )}
      {screen === "building" && (
        <Building
          key={riverRun}
          prompt={prompt}
          wardrobe={wardrobe}
          onEarn={earn}
          onShop={openShop}
          onDone={finishIngredients}
          paused={shopOpen}
        />
      )}
      {screen === "arcade" && (
        <ArcadeGame
          key={arcadeGame}
          game={arcadeGame}
          wardrobe={wardrobe}
          onEarn={earn}
          onPlay={startGame}
          onShop={openShop}
          requestQuiz={requestQuiz}
          paused={shopOpen}
        />
      )}
      {screen === "assembling" && (
        <main className="studio-canvas studio-build flex min-h-screen flex-col bg-paper text-ink md:flex-row">
          <BuildSidebar
            prompt={prompt}
            phase="assembly"
            step={Math.min(assemblyResults.length, 3)}
            results={assemblyResults}
            wardrobe={wardrobe}
            onShop={openShop}
            onReplay={() => {
              setAssemblyResults([]);
              setAssemblyRun((value) => value + 1);
            }}
          />
          <AssemblyGame
            key={assemblyRun}
            wardrobe={wardrobe}
            onEarn={earn}
            onShop={openShop}
            onProgress={setAssemblyResults}
            onDone={finishAssembly}
            layout={layout}
            onLayoutChange={setLayout}
          />
        </main>
      )}
      {screen === "payoff" && (
        <Payoff
          results={[...results, ...assemblyResults]}
          wardrobe={wardrobe}
          onShop={openShop}
          onStartOver={() => setScreen("landing")}
          layout={layout}
          onLayoutChange={setLayout}
          earned={earned}
        />
      )}
      {shopOpen && (
        <MascotShop
          wardrobe={wardrobe}
          onSelect={selectShopItem}
          onClose={() => setShopOpen(false)}
        />
      )}
    </div>
  );
}
