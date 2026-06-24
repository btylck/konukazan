import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { GhostButton, PrimaryButton } from "./Buttons";

export function Modal({ title, children, confirmText = "Tamam", cancelText, onConfirm, onCancel, tone = "blue" }) {
  const color = tone === "red" ? "bg-red-600" : tone === "green" ? "bg-green-600" : "bg-blue-600";
  return createPortal(
    <div className="kk-modal-backdrop fixed inset-0 z-[100] grid place-items-end bg-slate-950/45 p-4 backdrop-blur-sm md:place-items-center">
      <div className="kk-modal-surface w-full max-w-lg rounded-[2rem] bg-white p-6 text-slate-950 shadow-2xl shadow-slate-950/25">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-2xl font-black">{title}</h2>
          {onCancel ? (
            <button onClick={onCancel} className="kk-modal-close grid h-10 w-10 place-items-center rounded-2xl bg-slate-100 text-slate-500">
              <X size={18} />
            </button>
          ) : null}
        </div>
        <div className="kk-modal-body mt-4 font-semibold text-slate-600">{children}</div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {cancelText ? <GhostButton onClick={onCancel} className="flex-1">{cancelText}</GhostButton> : null}
          <PrimaryButton onClick={onConfirm || onCancel} className={`flex-1 ${color}`}>{confirmText}</PrimaryButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
