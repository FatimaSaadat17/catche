import { useEffect, useRef, useState, type ReactNode } from "react";
import { mascotItems, type Wardrobe } from "../game";
import Mascot from "./Mascot";
import { CoinBalance } from "./MascotShop";

type IconName =
  | "plus"
  | "edit"
  | "grid"
  | "flow"
  | "palette"
  | "arrow"
  | "book"
  | "menu"
  | "close"
  | "spark"
  | "wave";
function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    plus: "M10 4v12M4 10h12",
    edit: "m12 4 4 4M4 16l4-1L17 6a2.1 2.1 0 0 0-3-3l-9 9-1 4ZM10 3H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6",
    grid: "M3 3h5v5H3ZM12 3h5v5h-5ZM3 12h5v5H3ZM12 12h5v5h-5Z",
    flow: "M7 3h6v4H7ZM3 13h5v4H3ZM12 13h5v4h-5ZM10 7v3M5.5 13v-3h9v3",
    palette:
      "M10 3a7 7 0 1 0 0 14h1a2 2 0 0 0 1-3.7c-.7-.4-.5-1.3.3-1.3H14a3 3 0 0 0 3-3c0-3.3-3.1-6-7-6ZM6 8h.01M9 6h.01M13 7h.01M5 12h.01",
    arrow: "M10 15V5M5.5 9.5 10 5l4.5 4.5",
    book: "M3 4h5a3 3 0 0 1 2 1 3 3 0 0 1 2-1h5v12h-5a3 3 0 0 0-2 1 3 3 0 0 0-2-1H3ZM10 5v12",
    menu: "M3 4h14v12H3ZM8 4v12",
    close: "m5 5 10 10M15 5 5 15",
    spark: "m10 2 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z",
    wave: "M2 6q2-3 4 0t4 0 4 0 4 0M2 12q2-3 4 0t4 0 4 0 4 0",
  };
  return (
    <svg viewBox="0 0 20 20" className={`chat-icon ${className}`} fill="none" aria-hidden="true">
      <path
        d={paths[name]}
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ChatLanding({
  onStart,
  wardrobe,
  onShop,
  onPlay,
  controls,
  sendToChat,
  prompts,
}: {
  onStart: (prompt: string) => void;
  wardrobe: Wardrobe;
  onShop: () => void;
  onPlay: () => void;
  controls: ReactNode;
  sendToChat: boolean;
  prompts: string[][];
}) {
  const [prompt, setPrompt] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const buddy = mascotItems.find((item) => item.id === wardrobe.mascot)!;
  const icons: IconName[] = ["grid", "flow", "palette"];
  const descriptions = [
    "Fresh insights for a freshly roasted business.",
    "A warm welcome, one thoughtful step at a time.",
    "A little collection with a whole lot of color.",
  ];

  useEffect(() => {
    const screen = window.matchMedia("(max-width: 800px)");
    const resize = () => setMobile(screen.matches);
    resize();
    screen.addEventListener("change", resize);
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
      if (event.key === "Escape") {
        setNavOpen(false);
        setLibraryOpen(false);
        setHowOpen(false);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
      screen.removeEventListener("change", resize);
    };
  }, []);

  const choose = (value: string) => {
    setPrompt(value);
    setNavOpen(false);
    setLibraryOpen(false);
    input.current?.focus();
  };
  const newCreation = () => {
    setPrompt("");
    setLibraryOpen(false);
    setNavOpen(false);
    input.current?.focus();
  };
  const submit = () => {
    if (prompt.trim()) onStart(prompt.trim());
  };

  return (
    <main className={`chat-home ${navOpen ? "nav-is-open" : ""}`}>
      {navOpen && (
        <button
          className="chat-nav-scrim"
          onClick={() => setNavOpen(false)}
          aria-label="Close navigation"
        />
      )}
      <aside
        className="chat-sidebar"
        id="creation-navigation"
        aria-label="Workspace navigation"
        inert={(mobile && !navOpen) || undefined}
      >
        <div className="chat-sidebar-brand">
          <span className="chat-brand-symbol">
            <Icon name="spark" />
          </span>
          <span>
            catche<span className="chat-brand-light">arcade</span>
            <small>A LITTLE SPACE TO CREATE</small>
          </span>
          <button
            className="chat-nav-close"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
          >
            <Icon name="close" />
          </button>
        </div>
        <button className="chat-new-creation" onClick={newCreation}>
          <Icon name="edit" />
          <span>New creation</span>
          <Icon name="plus" />
        </button>
        <button
          className={`chat-sidebar-link ${libraryOpen ? "is-active" : ""}`}
          aria-expanded={libraryOpen}
          aria-controls="prompt-library"
          onClick={() => {
            setLibraryOpen((value) => !value);
            setNavOpen(false);
          }}
        >
          <Icon name="book" />
          Prompt library<span className="chat-soon-count">03</span>
        </button>

        <div className="chat-starters">
          <p className="chat-section-label">A PLACE TO START</p>
          {prompts.map(([label, value], index) => (
            <button
              key={label}
              className={prompt === value ? "is-selected" : ""}
              onClick={() => choose(value)}
            >
              <span className={`chat-starter-dot dot-${index}`} />
              <span>
                {
                  [
                    "A coffee roastery dashboard",
                    "A thoughtful onboarding flow",
                    "A colorful gradient gallery",
                  ][index]
                }
              </span>
              <span className="chat-starter-arrow">↗</span>
            </button>
          ))}
        </div>
        <div className="chat-sidebar-empty">
          <span className="chat-empty-line" />
          <p>
            Big things tend to start
            <br />
            with a little “what if.”
          </p>
          <span className="chat-tiny-spark">
            <Icon name="spark" />
          </span>
        </div>
        <div className="chat-sidebar-bottom">
          <button className="chat-buddy-card" onClick={onShop}>
            <span className="chat-buddy-portrait">
              <Mascot
                mascot={wardrobe.mascot}
                accessory={wardrobe.accessory}
                className="h-14 w-14"
              />
            </span>
            <span>
              <strong>{buddy.name}’s in your corner.</strong>
              <small>Your little creative sidekick.</small>
            </span>
            <span className="chat-buddy-arrow">↗</span>
          </button>
          <button
            className="chat-sidebar-help"
            onClick={() => {
              setHowOpen(true);
              setNavOpen(false);
            }}
          >
            <span>?</span>How the little magic works
            <Icon name="arrow" />
          </button>
          <div className="chat-workspace-profile">
            <span className="chat-profile-icon">Y</span>
            <span>
              Your creative space<small>Make something that feels like you.</small>
            </span>
            <span className="chat-online-dot" />
          </div>
        </div>
      </aside>

      <section className="chat-workspace">
        <header className="chat-header">
          <div className="chat-header-left">
            <button
              className="chat-mobile-menu"
              onClick={() => setNavOpen((value) => !value)}
              aria-label="Open navigation"
              aria-expanded={navOpen}
              aria-controls="creation-navigation"
            >
              <Icon name="menu" />
            </button>
            <span className="chat-header-title">Make playground</span>
            <span className="chat-mode-pill">
              <i />A little more playful
            </span>
          </div>
          <div className="chat-header-right">
            {controls}
            <button
              className="chat-how-button"
              onClick={() => setHowOpen((value) => !value)}
              aria-expanded={howOpen}
              aria-controls="how-making-works"
            >
              How it works
            </button>
            <CoinBalance coins={wardrobe.coins} onClick={onShop} />
          </div>
        </header>

        {howOpen && (
          <div
            className="chat-how-card"
            id="how-making-works"
            role="dialog"
            aria-label="How making works"
          >
            <div>
              <span className="chat-section-label">A LITTLE IDEA. A LITTLE PLAY.</span>
              <button onClick={() => setHowOpen(false)} aria-label="Close how it works">
                <Icon name="close" />
              </button>
            </div>
            <h2>The waiting is part of the fun.</h2>
            {[
              ["01", "Bring your idea", "Send a prompt to ChatGPT, or choose a game."],
              [
                "02",
                "Take a little adventure",
                "Steer your buddy’s boat, collect coins, or let them take over.",
              ],
              ["03", "Make it your own", "Try the block layout, Cat Dash, Pocket Quiz, or Star Wheel."],
            ].map(([number, title, text]) => (
              <div className="chat-how-step" key={number}>
                <span>{number}</span>
                <p>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="chat-main-body">
          <div className="chat-prompt-area">
            <div className="chat-welcome-mascot">
              <span />
              <Mascot
                mascot={wardrobe.mascot}
                accessory={wardrobe.accessory}
                className="relative h-[82px] w-[86px]"
              />
              <i className="chat-welcome-spark">
                <Icon name="spark" />
              </i>
            </div>
            <p className="chat-welcome-kicker">YOUR NEXT GOOD IDEA STARTS HERE</p>
            <h1>
              What will we <span>make today?</span>
            </h1>
            <p className="chat-welcome-copy">
              Bring a little imagination. We’ll take it from there.
            </p>

            <form
              className="chat-composer"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <label className="sr-only" htmlFor="creation-prompt">
                Describe the website you want to make
              </label>
              <textarea
                id="creation-prompt"
                ref={input}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    submit();
                  }
                }}
                placeholder="Describe the website you’re imagining..."
                spellCheck
              />
              <div className="chat-composer-toolbar">
                <div>
                  <button
                    type="button"
                    className={`chat-add-idea ${libraryOpen ? "is-active" : ""}`}
                    onClick={() => setLibraryOpen((value) => !value)}
                    aria-label="Browse prompt ideas"
                    aria-expanded={libraryOpen}
                    aria-controls="prompt-library"
                  >
                    <Icon name="plus" />
                  </button>
                  <span className="chat-creation-type">
                    <Icon name="grid" />
                    {sendToChat ? "Send to ChatGPT" : "Make a website"}
                  </span>
                </div>
                <div>
                  <span className="chat-enter-hint">Let’s see where it goes</span>
                  <button
                    type="button"
                    className="chat-submit"
                    disabled={!prompt.trim()}
                    aria-label={sendToChat ? "Send prompt and play" : "Start the playground"}
                    onClick={submit}
                  >
                    <Icon name="arrow" />
                  </button>
                </div>
              </div>
            </form>
            <div className="chat-prompt-meta">
              <span>A rough idea is a perfect start.</span>
              <span>
                <kbd>shift</kbd> + <kbd>enter</kbd> for a new line
              </span>
            </div>
            <div className="chat-suggestion-row" aria-label="Suggested ideas">
              {prompts.map(([label, value], index) => (
                <button
                  key={label}
                  className={`chat-suggestion suggestion-${index} ${prompt === value ? "is-selected" : ""}`}
                  onClick={() => choose(value)}
                  aria-pressed={prompt === value}
                >
                  <Icon name={icons[index]} />
                  {label}
                  <span>↗</span>
                </button>
              ))}
            </div>
            {libraryOpen && (
              <section
                className="chat-idea-library"
                id="prompt-library"
                aria-label="Prompt library"
              >
                <div className="chat-library-heading">
                  <span className="chat-section-label">BORROW A LITTLE INSPIRATION</span>
                  <button onClick={() => setLibraryOpen(false)} aria-label="Close prompt library">
                    <Icon name="close" />
                  </button>
                </div>
                <div className="chat-library-grid">
                  {prompts.map(([label, value], index) => (
                    <button key={label} onClick={() => choose(value)}>
                      <span className={`chat-library-icon library-icon-${index}`}>
                        <Icon name={icons[index]} />
                      </span>
                      <strong>{label}</strong>
                      <p>{descriptions[index]}</p>
                      <span className="chat-use-idea">
                        Make it yours <span>↗</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            <button className="chat-play-note" onClick={onPlay}>
              <span className="chat-play-note-icon">
                <Icon name="wave" />
              </span>
              <span>
                A little play while the big idea comes together.
                <small>Start with the Little River Run.</small>
              </span>
              <span>↗</span>
            </button>
          </div>
        </div>
        <footer className="chat-footer">
          <span className="chat-footer-dots">
            <i />
            <i />
            <i />
          </span>
          Made with a little imagination. And a lot of possibility.
        </footer>
      </section>
    </main>
  );
}
