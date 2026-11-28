import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  resizeLayoutBlock,
  swapLayoutBlocks,
  websitePieces,
  type DashboardBlock,
  type PieceId,
} from "../game";

export default function BlockLayoutBoard({
  layout,
  onChange,
  renderPiece,
  editable = true,
  compact = false,
  onActivity,
}: {
  layout: DashboardBlock[];
  onChange: (layout: DashboardBlock[]) => void;
  renderPiece: (id: PieceId, compact: boolean) => ReactNode;
  editable?: boolean;
  compact?: boolean;
  onActivity?: () => void;
}) {
  const instructions = useId();
  const [selected, setSelected] = useState<PieceId | null>(null);
  const [drag, setDrag] = useState<{
    id: PieceId;
    x: number;
    y: number;
    over: PieceId | null;
  } | null>(null);
  const [message, setMessage] = useState("Pick it up. Find its happy place.");
  const [snap, setSnap] = useState<PieceId | null>(null);
  const elements = useRef(new Map<PieceId, HTMLDivElement>());
  const previousRects = useRef(new Map<PieceId, DOMRect>());
  const gesture = useRef<{ id: PieceId; x: number; y: number; moved: boolean } | null>(null);
  const lastDrag = useRef(-Infinity);

  useLayoutEffect(() => {
    if (!previousRects.current.size) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elements.current.forEach((element, id) => {
        const from = previousRects.current.get(id);
        if (!from) return;
        element.getAnimations().forEach((animation) => animation.cancel());
        const to = element.getBoundingClientRect();
        if (!to.width || !to.height) return;
        element.animate(
          [
            {
              transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
            },
            { transform: "translate(0, 0) scale(1, 1)" },
          ],
          { duration: 360, easing: "cubic-bezier(.2,.8,.25,1.08)" },
        );
      });
    }
    previousRects.current.clear();
  }, [layout]);

  const update = (next: DashboardBlock[], id: PieceId, text: string) => {
    if (next === layout) return;
    previousRects.current = new Map(
      [...elements.current].map(([key, element]) => [key, element.getBoundingClientRect()]),
    );
    onActivity?.();
    onChange(next);
    setSnap(id);
    setMessage(text);
    setSelected(null);
  };

  const swap = (source: PieceId, target: PieceId) => {
    const name = websitePieces.find((piece) => piece.id === source)!.label;
    update(
      swapLayoutBlocks(layout, source, target),
      source,
      `${name}, snapped into a new spot. Lovely fit.`,
    );
  };

  const choose = (id: PieceId) => {
    if (performance.now() - lastDrag.current < 200) return;
    onActivity?.();
    if (selected && selected !== id) swap(selected, id);
    else {
      setSelected(selected === id ? null : id);
      setMessage(
        selected === id
          ? "Pick it up. Find its happy place."
          : "Now pick another block to swap, or use the arrow keys.",
      );
    }
  };

  const targetAt = (x: number, y: number) => {
    for (const [id, node] of elements.current) {
      const bounds = node.getBoundingClientRect();
      if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) return id;
    }
    return null;
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>, id: PieceId) => {
    if (
      !editable ||
      event.button !== 0 ||
      (event.target as Element).closest("[data-layout-resize]")
    )
      return;
    onActivity?.();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id, x: event.clientX, y: event.clientY, moved: false };
  };

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    if (!active) return;
    if (Math.hypot(event.clientX - active.x, event.clientY - active.y) > 6) active.moved = true;
    if (active.moved)
      setDrag({
        id: active.id,
        x: event.clientX,
        y: event.clientY,
        over: targetAt(event.clientX, event.clientY),
      });
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const active = gesture.current;
    gesture.current = null;
    setDrag(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (!active?.moved) return;
    lastDrag.current = performance.now();
    const target = targetAt(event.clientX, event.clientY);
    if (target && target !== active.id) swap(active.id, target);
    else setMessage("Drop onto another block to trade places. No wrong answers.");
  };

  return (
    <div className={`block-board ${compact ? "is-compact" : ""}`}>
      {editable && (
        <div className="block-board-hint">
          <span className="snap-seed" />
          <span id={instructions}>
            Drag a block to swap. Or tap any two. Make the chart and roast wide or small.
          </span>
        </div>
      )}
      <div
        className={`layout-grid ${compact ? "is-compact" : ""} ${editable ? "is-editable" : ""}`}
        role="group"
        aria-label="Your website layout"
        aria-describedby={editable ? instructions : undefined}
      >
        {layout.map((block, index) => {
          const piece = websitePieces.find((item) => item.id === block.id)!;
          const resizable = block.id === "orders" || block.id === "roast";
          return (
            <div
              key={block.id}
              ref={(node) => {
                if (node) elements.current.set(block.id, node);
                else elements.current.delete(block.id);
              }}
              className={`layout-block ${editable ? "is-editable" : ""} ${drag?.id === block.id ? "is-lifted" : ""} ${selected === block.id ? "is-picked" : ""} ${drag?.over === block.id && drag.id !== block.id ? "is-drop-target" : ""} ${snap === block.id ? "just-snapped" : ""}`}
              data-span={block.span}
              style={{ "--piece-color": piece.color } as CSSProperties}
              onPointerDown={(event) => pointerDown(event, block.id)}
              onPointerMove={pointerMove}
              onPointerUp={pointerUp}
              onPointerCancel={() => {
                gesture.current = null;
                setDrag(null);
              }}
              onClick={(event) => {
                if (editable && !(event.target as Element).closest("button")) choose(block.id);
              }}
            >
              {editable && (
                <div className="block-grab-bar">
                  <span className="block-index">{String(index + 1).padStart(2, "0")}</span>
                  <strong>{piece.label}</strong>
                  {resizable && (
                    <button
                      data-layout-resize
                      onClick={() =>
                        update(
                          resizeLayoutBlock(layout, block.id, block.span === 1 ? 2 : 1),
                          block.id,
                          `${piece.label} is now ${block.span === 1 ? "full" : "half"} width.`,
                        )
                      }
                      aria-label={`Make ${piece.label} ${block.span === 1 ? "full" : "half"} width`}
                      title={`Make ${block.span === 1 ? "wide" : "half width"}`}
                      className="block-width-toggle"
                    >
                      {block.span === 1 ? "Widen" : "Half"}
                      <svg viewBox="0 0 16 16" aria-hidden="true">
                        <path
                          d="M2 4h12v8H2Z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <path
                          d="M8 4v8"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeDasharray="2 1"
                        />
                      </svg>
                    </button>
                  )}
                  <button
                    className="block-grab-handle"
                    aria-label={`Move ${piece.label}. Press Enter to select, then arrow keys to move, or select another block to swap.`}
                    aria-pressed={selected === block.id}
                    onClick={() => choose(block.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        setSelected(null);
                        return;
                      }
                      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key))
                        return;
                      event.preventDefault();
                      const offset = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
                      const next = layout[index + offset];
                      if (next) swap(block.id, next.id);
                    }}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M5 3h.1m5.8 0h.1M5 8h.1m5.8 0h.1M5 13h.1m5.8 0h.1"
                        stroke="currentColor"
                        strokeWidth="2.7"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              )}
              <div className="layout-block-content" inert={editable || undefined}>
                {renderPiece(block.id, compact)}
              </div>
            </div>
          );
        })}
      </div>
      {editable && (
        <p className="layout-snap-status" role="status">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="m3 8 3 3 7-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {message}
        </p>
      )}
      {drag && (
        <div
          className="dragged-piece block-drag-preview"
          style={{
            left: drag.x,
            top: drag.y,
            backgroundColor: websitePieces.find((piece) => piece.id === drag.id)!.color,
          }}
          aria-hidden="true"
        >
          <div inert>{renderPiece(drag.id, true)}</div>
          <strong>{websitePieces.find((piece) => piece.id === drag.id)!.label}</strong>
        </div>
      )}
    </div>
  );
}
