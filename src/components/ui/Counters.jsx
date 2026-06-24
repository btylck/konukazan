import { Coins, Heart } from "lucide-react";

export function HeartCounter({ count }) {
  return (
    <div className="kk-resource-counter kk-heart-counter inline-flex items-center gap-2 rounded-xl border border-rose-100 bg-rose-50/70 px-3 py-2 font-black text-rose-700 shadow-sm shadow-neutral-950/5">
      <Heart size={18} fill="currentColor" /> {count}
    </div>
  );
}

export function CoinCounter({ count }) {
  return (
    <div className="kk-resource-counter kk-coin-counter inline-flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2 font-black text-amber-800 shadow-sm shadow-neutral-950/5">
      <Coins size={18} /> {count}
    </div>
  );
}

export function XPBar({ xp, levelInfo, light = false }) {
  const width = Math.min(100, Math.round(((xp - levelInfo.current) / (levelInfo.next - levelInfo.current)) * 100));
  return (
    <div>
      <div className={`mb-2 flex items-center justify-between text-xs font-black ${light ? "text-white/85" : "text-slate-500"}`}>
        <span>Seviye {levelInfo.level}</span>
        <span>{xp}/{levelInfo.next} XP</span>
      </div>
      <div className={`h-3 overflow-hidden rounded-full border ${light ? "border-white/20 bg-white/18" : "border-stone-200 bg-stone-100"}`}>
        <div className="h-full rounded-full bg-[#151515] transition-all duration-700" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function ProgressRing({ value, label }) {
  const deg = (value / 100) * 360;
  return (
    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full border border-stone-200 shadow-sm shadow-neutral-950/5" style={{ background: `conic-gradient(#151515 ${deg}deg, #E8E1D6 ${deg}deg)` }}>
      <div className="grid h-14 w-14 place-items-center rounded-full bg-[#fbfaf6] text-center shadow-inner shadow-neutral-950/5">
        <span className="text-base font-black leading-none text-neutral-950">{value}%</span>
        <span className="text-[9px] font-bold leading-none text-stone-500">{label}</span>
      </div>
    </div>
  );
}
