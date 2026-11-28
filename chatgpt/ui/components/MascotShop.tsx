import { useEffect, useRef, useState } from "react";
import {
  accessoryItems,
  mascotItems,
  ownsItem,
  palette,
  type ShopItem,
  type Wardrobe,
} from "../game";
import Mascot from "./Mascot";

export function CoinIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill={palette.butter} stroke="#C8A95B" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="8" stroke="#D9BC71" strokeWidth="1" />
      <path
        d="m14 7 2 4.5 5 .5-3.7 3.4 1 4.6-4.3-2.4L9.7 20l1-4.6L7 12l5-.5Z"
        fill="#B58C37"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CoinBalance({ coins, onClick }: { coins: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="coin-balance"
      aria-label={`Open mascot shop, ${coins} coins`}
    >
      <CoinIcon />
      <span>{coins}</span>
      <span className="coin-balance-divider" />
      <span className="text-[10px]">Shop</span>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <path
          d="m6 4 4 4-4 4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

export default function MascotShop({
  wardrobe,
  onSelect,
  onClose,
}: {
  wardrobe: Wardrobe;
  onSelect: (item: ShopItem) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"mascot" | "accessory">("mascot");
  const [announcement, setAnnouncement] = useState("");
  const mascot = mascotItems.find((item) => item.id === wardrobe.mascot)!;
  const accessory = accessoryItems.find((item) => item.id === wardrobe.accessory)!;
  const items = tab === "mascot" ? mascotItems : accessoryItems;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const select = (item: ShopItem) => {
    const owned = ownsItem(wardrobe, item);
    onSelect(item);
    setAnnouncement(
      owned
        ? `${item.name} equipped.`
        : `${item.name} unlocked and equipped for ${item.price} coins.`,
    );
  };

  return (
    <dialog
      ref={dialog}
      className="shop-dialog"
      aria-labelledby="shop-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="shop-content">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">The buddy club</p>
            <h2
              id="shop-title"
              className="mt-2 text-[clamp(32px,5vw,48px)] font-black leading-none tracking-[-0.065em]"
            >
              A little more personality.
            </h2>
            <p className="mt-3 text-xs font-medium leading-5">
              Good company deserves a very good little outfit.
            </p>
          </div>
          <button onClick={onClose} className="shop-close" aria-label="Close mascot shop">
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
              <path
                d="m5 5 10 10M15 5 5 15"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="shop-layout">
          <div className="shop-dressing-room" style={{ backgroundColor: mascot.color }}>
            <span className="rounded-full bg-[#191919] px-3 py-1.5 text-[8px] font-black uppercase tracking-[.14em] text-[#F6F4EC]">
              Your current sidekick
            </span>
            <div className="relative flex flex-1 items-center justify-center py-7">
              <div className="absolute h-36 w-36 rounded-full bg-white/35" />
              <Mascot
                mascot={wardrobe.mascot}
                accessory={wardrobe.accessory}
                cheering
                className="relative h-[190px] w-[190px]"
              />
            </div>
            <h3 className="text-3xl font-black tracking-[-.06em]">{mascot.name}</h3>
            <p className="mt-1 text-[10px] font-bold">
              {accessory.id === "none"
                ? "Perfectly, wonderfully themselves."
                : `Wearing ${accessory.name.toLowerCase()}.`}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2 rounded-full bg-white/70 px-4 py-3 text-xs font-black">
              <CoinIcon />
              {wardrobe.coins} coins to play with
            </div>
          </div>

          <div className="min-w-0">
            <div
              className="mb-4 flex gap-1 rounded-full bg-[#E8E4D8] p-1.5"
              aria-label="Shop category"
            >
              <button
                onClick={() => setTab("mascot")}
                aria-pressed={tab === "mascot"}
                className={`shop-tab ${tab === "mascot" ? "is-active" : ""}`}
              >
                Meet the mascots
              </button>
              <button
                onClick={() => setTab("accessory")}
                aria-pressed={tab === "accessory"}
                className={`shop-tab ${tab === "accessory" ? "is-active" : ""}`}
              >
                Little extras
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {items.map((item) => {
                const owned = ownsItem(wardrobe, item);
                const equipped =
                  item.kind === "mascot"
                    ? wardrobe.mascot === item.id
                    : wardrobe.accessory === item.id;
                const affordable = owned || wardrobe.coins >= item.price;
                return (
                  <div key={item.id} className={`shop-item ${equipped ? "is-equipped" : ""}`}>
                    <div className="shop-item-picture" style={{ backgroundColor: item.color }}>
                      <Mascot
                        mascot={item.kind === "mascot" ? item.id : wardrobe.mascot}
                        accessory={item.kind === "accessory" ? item.id : "none"}
                        className="h-[88px] w-[94px]"
                      />
                      {equipped && (
                        <span className="shop-equipped-mark" aria-label="Equipped">
                          ✓
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-sm font-black tracking-[-.025em]">{item.name}</h3>
                    <p className="mt-1 min-h-8 text-[10px] font-medium leading-4">
                      {item.description}
                    </p>
                    <button
                      onClick={() => select(item)}
                      disabled={!affordable || equipped}
                      aria-label={
                        equipped
                          ? `${item.name}, equipped`
                          : owned
                            ? `Equip ${item.name}`
                            : `Buy and equip ${item.name} for ${item.price} coins`
                      }
                      className="shop-buy"
                    >
                      {equipped ? (
                        "Equipped"
                      ) : owned ? (
                        "Wear it"
                      ) : (
                        <>
                          <CoinIcon className="h-4 w-4" />
                          {item.price}
                          <span className="ml-auto">
                            {affordable ? "Get it" : `Need ${item.price - wardrobe.coins}`}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-[10px] font-semibold leading-5 opacity-60">
              Every creative choice earns 10 coins. Every delivery earns 20. Sitting back earns just
              as much.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-sm text-[9px] font-medium leading-4 opacity-55">
            Just-for-fun coins. No real purchases. Your coins and collection stay with you for this
            visit.
          </p>
          <button
            onClick={onClose}
            className="rounded-full bg-[#191919] px-6 py-3 text-xs font-black text-[#F6F4EC]"
          >
            Back to the good stuff
          </button>
        </div>
        <p className="sr-only" role="status">
          {announcement}
        </p>
      </div>
    </dialog>
  );
}
