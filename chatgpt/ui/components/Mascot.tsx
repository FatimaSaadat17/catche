import { useId } from "react";
import { palette, type AccessoryId, type MascotId } from "../game";

const names = {
  sprout: "Sprout, a soft mint-green little blob",
  mochi: "Mochi, a rosy bunny with big curious eyes",
  sunny: "Sunny, a butter-yellow flower",
  pip: "Pip, a sunny yellow abstract blob with blue mittens and coral cheeks",
};
const fills = {
  sprout: ["#D0E9DA", "#A2CCB6"],
  mochi: ["#FAD3DC", "#EFA6BA"],
  sunny: ["#FFF0AD", "#F5D877"],
  pip: ["#FFE98A", "#FFD34D"],
};
const OUTLINE = "#454138";

export default function Mascot({
  mood = "happy",
  cheering = false,
  mascot = "sprout",
  accessory = "none",
  className = "h-[150px] w-[160px]",
}: {
  mood?: "happy" | "sweat" | "proud";
  cheering?: boolean;
  mascot?: MascotId;
  accessory?: AccessoryId;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const primaryBlob = mascot === "pip";
  const eyeY = primaryBlob ? 81 : 84;
  const eyeX = [67, 113];

  return (
    <svg
      viewBox="0 0 180 175"
      role="img"
      className={`mascot-art overflow-visible ${className} ${cheering ? "mascot-cheer" : ""}`}
      aria-label={names[mascot]}
    >
      <defs>
        <linearGradient
          id={`${id}-body`}
          x1="0"
          y1="0"
          x2=".7"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor={fills[mascot][0]} />
          <stop offset="1" stopColor={fills[mascot][1]} />
        </linearGradient>
        <radialGradient id={`${id}-iris`} cx=".4" cy=".3" r=".8">
          <stop stopColor="#C9EAE2" />
          <stop offset="1" stopColor="#83B8AB" />
        </radialGradient>
      </defs>
      <ellipse cx="91" cy="162" rx="40" ry="5" fill="#333B2920" />
      <g className={mood === "sweat" ? "mascot-flex" : ""}>
        {primaryBlob ? (
          <>
            <ellipse
              cx="65"
              cy="151"
              rx="13"
              ry="8"
              fill="#527CFA"
              transform="rotate(-12 65 151)"
            />
            <ellipse
              cx="116"
              cy="151"
              rx="13"
              ry="8"
              fill="#527CFA"
              transform="rotate(12 116 151)"
            />
            <path
              d={
                cheering || mood === "sweat"
                  ? "M39 109C18 107 10 89 18 84c10-6 14 12 25 12Zm102 0c21-2 29-20 21-25-10-6-14 12-25 12Z"
                  : "M39 103c-17-6-28 6-23 16 5 11 18 4 28-3m97-13c17-6 28 6 23 16-5 11-18 4-28-3"
              }
              fill="#527CFA"
            />
            <path
              d="M86 24c17-11 39-2 42 16 23-3 37 16 28 37 17 18 7 45-15 47-3 23-28 34-47 22-21 12-46 3-49-18-24 1-37-23-25-43-11-23 3-43 26-42 3-19 23-28 40-19Z"
              fill={`url(#${id}-body)`}
            />
            <ellipse
              cx="58"
              cy="43"
              rx="12"
              ry="5"
              fill="#FFF9D8"
              opacity=".65"
              transform="rotate(-24 58 43)"
            />
          </>
        ) : (
          <>
            <path
              d={
                cheering || mood === "sweat"
                  ? "M42 110 24 91m114 19 18-19"
                  : "M42 112 27 121m111-9 15 9"
              }
              fill="none"
              stroke={OUTLINE}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="m68 145-4 14m48-14 4 14"
              stroke={OUTLINE}
              strokeWidth="5"
              strokeLinecap="round"
            />
            {mascot === "mochi" && (
              <g fill={fills.mochi[0]} stroke="#D697A8" strokeWidth="2">
                <path d="M54 66C31 43 28 8 42 7s24 26 28 53" />
                <path d="M110 60c4-27 14-54 28-53s11 36-12 59" />
                <path
                  d="M52 43 43 20m85 23 9-23"
                  stroke="#EBA6B9"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
            )}
            <path
              d={
                mascot === "sunny"
                  ? "M90 33c14-24 36-19 34 5 27-10 41 9 22 27 28 6 27 31 2 38 17 23 0 42-24 28 0 27-25 31-34 8-12 24-36 17-33-8-26 13-42-6-24-28-25-7-26-32 2-38-19-20-3-37 22-27-2-24 20-29 33-5Z"
                  : mascot === "mochi"
                    ? "M90 46c34 0 59 16 59 53 0 36-26 52-59 52s-59-16-59-52c0-37 25-53 59-53Z"
                    : "M88 28c20-9 39 3 43 20 25-1 32 21 22 39 17 19 5 43-13 45-8 25-34 27-51 16-21 13-45 3-46-16-24-3-30-28-15-44-12-19-1-42 22-40 3-20 20-28 38-20Z"
              }
              fill={`url(#${id}-body)`}
            />
            <ellipse
              cx="57"
              cy="44"
              rx="11"
              ry="5"
              fill="white"
              opacity=".2"
              transform="rotate(-25 57 44)"
            />
          </>
        )}
        {eyeX.map((x, index) =>
          mood === "proud" ? (
            <path
              key={x}
              d={`M${x - 11} ${eyeY + 3}q11-14 22 0`}
              fill="none"
              stroke={OUTLINE}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          ) : (
            <g key={x} className={`mascot-eye ${index === 1 ? "mascot-eye-delay" : ""}`}>
              <ellipse
                cx={x}
                cy={eyeY}
                rx="19"
                ry="24"
                fill="#FFFDF7"
                stroke={OUTLINE}
                strokeWidth={primaryBlob ? 0 : 1.5}
              />
              <ellipse
                cx={x + (index ? -2 : 2)}
                cy={eyeY + 1}
                rx={primaryBlob ? 16 : 15}
                ry="21"
                fill={primaryBlob ? "#527CFA" : `url(#${id}-iris)`}
              />
              <ellipse cx={x + (index ? -2 : 2)} cy={eyeY - 1} rx="12" ry="19" fill="#222821" />
              <ellipse
                cx={x - 4}
                cy={eyeY - 10}
                rx="4.5"
                ry="6.5"
                fill="#FFFDF7"
                transform={`rotate(20 ${x - 4} ${eyeY - 10})`}
              />
              <circle cx={x + 7} cy={eyeY + 10} r="2.5" fill="#FFFDF7" opacity=".8" />
            </g>
          ),
        )}
        <ellipse
          cx="47"
          cy="111"
          rx="8"
          ry="4"
          fill={primaryBlob ? "#FF786F" : "#ECA9A8"}
          opacity={primaryBlob ? ".9" : ".55"}
        />
        <ellipse
          cx="133"
          cy="111"
          rx="8"
          ry="4"
          fill={primaryBlob ? "#FF786F" : "#ECA9A8"}
          opacity={primaryBlob ? ".9" : ".55"}
        />
        <path
          d={mood === "sweat" ? "M83 116q7-6 14 0" : "M82 111q8 12 16 0"}
          fill="none"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinecap="round"
        />
        {accessory === "cap" && (
          <g stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M49 48c0-24 18-34 40-34 25 0 39 14 39 34Z" fill={palette.indigo} />
            <path d="M48 46h91c8 0 9 11-1 12H48Z" fill="#7D8AC8" />
            <path d="M88 16v27" fill="none" stroke="#FFFFFF70" strokeWidth="1.5" />
          </g>
        )}
        {accessory === "headphones" && (
          <g stroke={OUTLINE} strokeWidth="2.5">
            <path d="M30 89V68c0-59 120-59 120 0v21" fill="none" strokeWidth="7" />
            <rect x="22" y="72" width="21" height="36" rx="10" fill={palette.coral} />
            <rect x="137" y="72" width="21" height="36" rx="10" fill={palette.coral} />
          </g>
        )}
        {accessory === "crown" && (
          <g stroke={OUTLINE} strokeWidth="2.3" strokeLinejoin="round">
            <path d="m58 33-5-24 24 14L90 3l13 20 24-14-5 24Z" fill={palette.butter} />
            <rect x="59" y="32" width="62" height="10" rx="3" fill="#E6B960" />
            <circle cx="90" cy="29" r="3.5" fill={palette.blush} stroke="none" />
          </g>
        )}
        {mood === "sweat" && (
          <path className="sweat-drop" d="M153 44c8 10 8 18 0 18s-8-8 0-18Z" fill={palette.sky} />
        )}
      </g>
    </svg>
  );
}
