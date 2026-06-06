import { ChevronRight } from "lucide-react";

export function PrimaryButton({ children, onClick, type = "button", icon: Icon = ChevronRight, className = "", disabled = false }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`button-pop primary-button inline-flex min-h-11 items-center justify-center gap-2 px-5 font-black text-white disabled:cursor-not-allowed disabled:opacity-85 ${className}`}
    >
      {children}
      {Icon ? <Icon size={19} strokeWidth={3} /> : null}
    </button>
  );
}

export function GhostButton({ children, onClick, type = "button", className = "", disabled = false }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`button-pop secondary-button inline-flex min-h-11 items-center justify-center rounded-2xl px-5 font-black text-slate-800 disabled:cursor-not-allowed disabled:opacity-80 ${className}`}
    >
      {children}
    </button>
  );
}
