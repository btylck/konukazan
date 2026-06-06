import { Coins, Heart } from "lucide-react";

export function HeartCounter({ count }) {
  return (
    <div className="kk-resource-counter kk-heart-counter shake-heart inline-flex items-center gap-2 rounded-2xl bg-rose-50 px-3 py-2 font-black text-rose-600 shadow-lg shadow-rose-300/20">
      <Heart size={18} fill="currentColor" /> {count}
    </div>
  );
}

export function CoinCounter({ count }) {
  return (
    <div className="kk-resource-counter kk-coin-counter inline-flex items-center gap-2 rounded-2xl bg-amber-50 px-3 py-2 font-black text-amber-600 shadow-lg shadow-amber-300/20">
      <Coins className="coin-spin" size={18} /> {count}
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
      <div className={`h-4 overflow-hidden rounded-full shadow-inner ${light ? "bg-white/25" : "bg-slate-200"}`}>
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-blue-500 to-violet-500 shadow-lg shadow-cyan-300/30 transition-all duration-700" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function ProgressRing({ value, label }) {
  const deg = (value / 100) * 360;
  return (
    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-full shadow-sm" style={{ background: `conic-gradient(#22c55e ${deg}deg, #e2e8f0 ${deg}deg)` }}>
      <div className="grid h-14 w-14 place-items-center rounded-full bg-white text-center shadow-inner">
        <span className="text-base font-black leading-none text-slate-950">{value}%</span>
        <span className="text-[9px] font-bold leading-none text-slate-500">{label}</span>
      </div>
    </div>
  );
}
