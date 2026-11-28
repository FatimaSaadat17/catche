import { useState } from "react";
import { defaultLayout, palette, type DashboardBlock, type PieceId } from "../game";
import BlockLayoutBoard from "./BlockLayoutBoard";

type Filter = "This week" | "This month" | "All time";
const colors = [
  palette.butter,
  palette.blush,
  palette.sky,
  palette.coral,
  palette.mint,
  palette.butter,
  palette.sky,
];
const chartData: Record<Filter, number[]> = {
  "This week": [42, 68, 54, 84, 62, 92, 74],
  "This month": [70, 48, 76, 58, 90, 66, 82],
  "All time": [52, 63, 72, 64, 82, 88, 98],
};

export function WebsitePiece({
  id,
  compact = false,
  filter = "This week",
  onFilterChange,
}: {
  id: PieceId;
  compact?: boolean;
  filter?: Filter;
  onFilterChange?: (filter: Filter) => void;
}) {
  const size = compact ? "is-compact" : "";
  if (id === "welcome") {
    return (
      <div className={`coffee-header ${size}`}>
        <div>
          <span className="coffee-brand">Northstar Coffee Co.</span>
          <h1>
            Good morning,
            <br />
            coffee people.
          </h1>
        </div>
        <div className="coffee-filters" aria-label="Dashboard date range">
          {(["This week", "This month", "All time"] as const).map((item) =>
            compact ? (
              <span key={item} className={filter === item ? "is-selected" : ""}>
                {item}
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onFilterChange?.(item)}
                aria-pressed={filter === item}
                className={filter === item ? "is-selected" : ""}
              >
                {item}
              </button>
            ),
          )}
        </div>
      </div>
    );
  }
  if (id === "metrics") {
    return (
      <div className={`coffee-metrics ${size}`}>
        {[
          [
            "Fresh revenue",
            filter === "This week" ? "$18.4k" : filter === "This month" ? "$72.8k" : "$428k",
            "+12%",
            palette.butter,
          ],
          [
            "Coffee roasted",
            filter === "This week" ? "842 kg" : filter === "This month" ? "3,268 kg" : "18.6t",
            "+8%",
            palette.sky,
          ],
          [
            "Happy orders",
            filter === "This week" ? "398" : filter === "This month" ? "1,592" : "9,480",
            "+19%",
            palette.mint,
          ],
        ].map(([label, value, change, color]) => (
          <div key={label} className="coffee-metric" style={{ backgroundColor: color }}>
            <p>{label}</p>
            <div>
              <strong>{value}</strong>
              <span>{change}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (id === "orders") {
    return (
      <div className={`coffee-chart ${size}`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2>Orders are brewing</h2>
            <p>Daily orders across every channel</p>
          </div>
          <svg viewBox="0 0 28 28" className="h-7 w-7 shrink-0" aria-hidden="true">
            <path
              d="M14 0c.7 9.7 4.3 13.3 14 14-9.7.7-13.3 4.3-14 14C13.3 18.3 9.7 14.7 0 14 9.7 13.3 13.3 9.7 14 0Z"
              fill={palette.coral}
            />
          </svg>
        </div>
        <div
          className="coffee-bars"
          role="img"
          aria-label={`${filter} orders: ${chartData[filter].map((height) => height + 40).join(", ")}`}
        >
          {chartData[filter].map((height, index) => (
            <div key={index} className="coffee-bar-track" title={`${height + 40} orders`}>
              <span style={{ height: `${height}%`, backgroundColor: colors[index] }} />
            </div>
          ))}
        </div>
        <div className="coffee-days" aria-hidden="true">
          {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
            <span key={index}>{day}</span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={`coffee-roast ${size}`}>
      <p>Top roast</p>
      <div className="coffee-roast-label">
        <span>
          Honey
          <br />
          Process
        </span>
      </div>
      <strong>128 bags found homes</strong>
    </div>
  );
}

export default function Dashboard({
  layout,
  onLayoutChange,
}: {
  layout: DashboardBlock[];
  onLayoutChange: (layout: DashboardBlock[]) => void;
}) {
  const [filter, setFilter] = useState<Filter>("This week");
  const [editing, setEditing] = useState(false);
  return (
    <div className="dashboard-reveal w-full max-w-[980px] rounded-[36px] bg-ink p-3 shadow-[10px_12px_0_#5EC269]">
      <div className="rounded-[28px] bg-paper p-5 md:p-8">
        <div className="dashboard-layout-toolbar">
          <span>
            <i />
            Made a little more you.
          </span>
          <div>
            {editing && <button onClick={() => onLayoutChange(defaultLayout)}>Reset layout</button>}
            <button
              className={editing ? "is-active" : ""}
              onClick={() => setEditing((value) => !value)}
            >
              {editing ? "Done arranging" : "Rearrange blocks"}
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M2 2h5v5H2Zm7 0h5v5H9ZM2 9h5v5H2Zm7 0h5v5H9Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
        <BlockLayoutBoard
          layout={layout}
          onChange={onLayoutChange}
          editable={editing}
          renderPiece={(id, compact) => (
            <WebsitePiece id={id} compact={compact} filter={filter} onFilterChange={setFilter} />
          )}
        />
      </div>
    </div>
  );
}
