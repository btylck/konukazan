import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { GhostButton, PrimaryButton } from "./Buttons";

export function Modal({ title, children, confirmText = "Tamam", cancelText, onConfirm, onCancel, tone = "blue" }) {
  const color = tone === "red" ? "kk-danger-action" : tone === "green" ? "kk-success-action" : "kk-ink-action";
  return createPortal(
    <div className="kk-modal-backdrop fixed inset-0 z-[100] grid place-items-end bg-neutral-950/34 p-4 md:place-items-center">
      <div className="kk-modal-surface w-full max-w-lg rounded-[1.35rem] border border-stone-200 bg-[#fbfaf6] p-6 text-neutral-950 shadow-xl shadow-neutral-950/10">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-2xl font-bold tracking-normal">{title}</h2>
          {onCancel ? (
            <button onClick={onCancel} className="kk-modal-close grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-stone-100 text-stone-600">
              <X size={18} />
            </button>
          ) : null}
        </div>
        <div className="kk-modal-body mt-4 font-semibold leading-7 text-stone-600">{children}</div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {cancelText ? <GhostButton onClick={onCancel} className="flex-1">{cancelText}</GhostButton> : null}
          <PrimaryButton onClick={onConfirm || onCancel} className={`flex-1 ${color}`}>{confirmText}</PrimaryButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
