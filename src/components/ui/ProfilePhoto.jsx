import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { brandConfig } from "../../config/brand";
import { updateProfileFields, uploadProfilePhoto } from "../../lib/supabaseDb";

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const CROP_SIZE = 512;
const PREVIEW_SIZE = 240;

export function ProfilePhoto({ game, size = "md", editable = false, className = "", onClick, ariaLabel }) {
  const [broken, setBroken] = useState(false);
  const [error, setError] = useState("");
  const [cropFile, setCropFile] = useState(null);
  const [cropSrc, setCropSrc] = useState("");
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  const sizes = {
    sm: "h-12 w-12",
    md: "h-14 w-14",
    lg: "h-28 w-28",
  };
  const rawProfileImage = String(game.state.profileImage || "").trim();
  const isOldPlaceholder =
    !rawProfileImage ||
    rawProfileImage.includes("profile-placeholder") ||
    rawProfileImage.includes("default-profile") ||
    rawProfileImage.includes("/images/konukazan-profile") ||
    rawProfileImage.includes("/images/konukazan-coach-profile") ||
    rawProfileImage.includes("/brand/konukazan-icon") ||
    rawProfileImage.includes("/icons/png/app/main-icon") ||
    rawProfileImage.includes("/icons/svg/konukazan-") ||
    rawProfileImage.includes("gravatar.com/avatar") ||
    rawProfileImage.includes("ui-avatars.com");
  const avatarUrl = !broken && !isOldPlaceholder ? rawProfileImage : "";
  const hasDiamondFrame = game.state.profileFrame === "diamond" || game.state.topicMastery?.profileFrame === "diamond";

  async function pickImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setError("");
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Sadece PNG, JPG, JPEG veya WEBP fotoğraf yükleyebilirsin.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Profil fotoğrafı en fazla 4 MB olabilir.");
      return;
    }
    const dataUrl = await readAsDataUrl(file);
    setCropFile(file);
    setCropSrc(dataUrl);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  }

  function startDrag(event) {
    event.preventDefault();
    const point = getPoint(event);
    setDragStart({ point, position });
  }

  function moveDrag(event) {
    if (!dragStart) return;
    const point = getPoint(event);
    const next = {
      x: clamp(dragStart.position.x + point.x - dragStart.point.x, -90, 90),
      y: clamp(dragStart.position.y + point.y - dragStart.point.y, -90, 90),
    };
    setPosition(next);
  }

  function endDrag() {
    setDragStart(null);
  }

  async function saveCroppedPhoto() {
    if (!cropSrc || !cropFile) return;
    setSaving(true);
    setError("");
    try {
      const blob = await cropImage(cropSrc, zoom, position);
      const demoMode = !game.state.userId || String(game.state.userId).startsWith("demo-") || String(game.state.userId).startsWith("local-");
      if (demoMode) {
        const dataUrl = await readBlobAsDataUrl(blob);
        game.saveProfile({ profileImage: dataUrl, avatarStyle: "photo" });
      } else {
        const result = await uploadProfilePhoto(game.state, blob);
        if (result.ok && result.publicUrl) {
          game.update?.({ profileImage: result.publicUrl, avatarStyle: "photo" });
        }
      }
      setBroken(false);
      closeCropper();
    } catch (uploadError) {
      setError(uploadError.message || "Profil fotoğrafı yüklenemedi. Eski fotoğrafın korunuyor.");
    } finally {
      setSaving(false);
    }
  }

  async function useGooglePhoto() {
    const googleAvatar = game.state.googleAvatarUrl;
    if (!googleAvatar) return;
    setSaving(true);
    setError("");
    try {
      if (!game.state.userId || String(game.state.userId).startsWith("demo-") || String(game.state.userId).startsWith("local-")) {
        game.saveProfile({ profileImage: googleAvatar, avatarStyle: "photo" });
      } else {
        await updateProfileFields(game.state, { profileImage: googleAvatar });
        game.update?.({ profileImage: googleAvatar, avatarStyle: "photo" });
      }
      setBroken(false);
      closeCropper();
    } catch (googleError) {
      setError(googleError.message || "Google fotoğrafı kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function useDefaultAvatar() {
    setSaving(true);
    setError("");
    try {
      if (!game.state.userId || String(game.state.userId).startsWith("demo-") || String(game.state.userId).startsWith("local-")) {
        game.saveProfile({ profileImage: "", avatarStyle: "default" });
      } else {
        await updateProfileFields(game.state, { profileImage: "" });
        game.update?.({ profileImage: "", avatarStyle: "default" });
      }
      setBroken(false);
      closeCropper();
    } catch (defaultError) {
      setError(defaultError.message || "KonuKazan avatarı kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  function closeCropper() {
    setCropFile(null);
    setCropSrc("");
    setDragStart(null);
  }

  return (
    <>
      <button
        type="button"
        className={`profile-photo group relative grid ${sizes[size]} shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-white shadow-md shadow-blue-950/10 outline-none ring-1 ring-blue-100/80 transition focus-visible:ring-2 focus-visible:ring-blue-300 ${hasDiamondFrame ? "kk-diamond-frame" : ""} ${editable || onClick ? "cursor-pointer" : ""} ${className}`}
        onClick={() => {
          if (editable) inputRef.current?.click();
          onClick?.();
        }}
        aria-label={ariaLabel || (editable ? "Profil fotografini degistir" : "Profil fotografi")}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt="Profil"
            className="h-full w-full rounded-full object-cover"
            onError={() => {
              if (avatarUrl !== brandConfig.profileImage) setBroken(true);
            }}
          />
        ) : (
          <DefaultProfileIcon />
        )}
        {editable ? (
          <>
            <span className="absolute inset-0 grid place-items-center bg-slate-950/0 text-xs font-black text-white opacity-0 transition group-hover:bg-slate-950/35 group-hover:opacity-100">
              Değiştir
            </span>
            <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="sr-only" onChange={pickImage} />
          </>
        ) : null}
      </button>
      {error && editable ? <p className="mt-2 text-sm font-bold text-rose-600">{error}</p> : null}
      {cropSrc ? createPortal(
        <div className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm" onMouseMove={moveDrag} onMouseUp={endDrag} onTouchMove={moveDrag} onTouchEnd={endDrag}>
          <div className="w-full max-w-lg rounded-[2rem] border border-white/50 bg-white/95 p-5 shadow-2xl shadow-slate-950/25 dark:border-slate-700 dark:bg-slate-900/95">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-950 dark:text-white">Profil fotoğrafını ayarla</h3>
                <p className="mt-1 text-sm font-bold text-slate-500 dark:text-slate-300">Fotoğrafı sürükle, yakınlaştır ve yuvarlak avatar olarak kaydet.</p>
              </div>
              <button type="button" className="rounded-full bg-slate-100 px-3 py-2 font-black text-slate-700 dark:bg-slate-800 dark:text-slate-100" onClick={closeCropper}>Kapat</button>
            </div>
            <div className="mt-5 grid place-items-center">
              <div
                className="relative h-[240px] w-[240px] overflow-hidden rounded-full border-4 border-white bg-slate-100 shadow-xl shadow-blue-900/20 ring-4 ring-blue-200 dark:border-slate-800 dark:bg-slate-950 dark:ring-blue-500/40"
                onMouseDown={startDrag}
                onTouchStart={startDrag}
              >
                <img
                  src={cropSrc}
                  alt="Kırpma önizlemesi"
                  draggable="false"
                  className="absolute left-1/2 top-1/2 max-w-none select-none"
                  style={{
                    transform: `translate(calc(-50% + ${position.x}px), calc(-50% + ${position.y}px)) scale(${zoom})`,
                    minWidth: "100%",
                    minHeight: "100%",
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                  }}
                />
              </div>
            </div>
            <label className="mt-5 block text-sm font-black text-slate-700 dark:text-slate-200">
              Yakınlaştır
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="mt-2 w-full accent-blue-600"
              />
            </label>
            {error ? <p className="mt-3 rounded-2xl bg-rose-50 p-3 text-sm font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p> : null}
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              {game.state.googleAvatarUrl ? (
                <button type="button" className="rounded-2xl bg-white px-4 py-3 font-black text-cyan-700 shadow-sm ring-1 ring-cyan-100 transition hover:bg-cyan-50 dark:bg-slate-900 dark:text-cyan-200 dark:ring-cyan-500/30" onClick={useGooglePhoto} disabled={saving}>
                  Google fotoğrafı
                </button>
              ) : null}
              <button type="button" className="rounded-2xl bg-white px-4 py-3 font-black text-blue-700 shadow-sm ring-1 ring-blue-100 transition hover:bg-blue-50 dark:bg-slate-900 dark:text-blue-200 dark:ring-blue-500/30" onClick={useDefaultAvatar} disabled={saving}>
                KonuKazan avatarı
              </button>
              <button type="button" className="rounded-2xl bg-white px-4 py-3 font-black text-blue-700 shadow-sm ring-1 ring-blue-100 transition hover:bg-blue-50 dark:bg-slate-900 dark:text-blue-200 dark:ring-blue-500/30" onClick={() => inputRef.current?.click()} disabled={saving}>
                Fotoğraf seç
              </button>
              <button type="button" className="rounded-2xl bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 px-5 py-3 font-black text-white shadow-lg shadow-blue-500/25 transition hover:-translate-y-0.5 disabled:opacity-60" onClick={saveCroppedPhoto} disabled={saving}>
                {saving ? "Kaydediliyor..." : "Kırp ve kaydet"}
              </button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

export function DefaultProfileIcon() {
  const [broken, setBroken] = useState(false);
  if (!broken) {
    return (
      <span className="grid h-full w-full place-items-center rounded-full bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-[12%]">
        <img
          src={brandConfig.profileImage}
          alt=""
          className="h-full w-full rounded-[28%] object-cover shadow-sm"
          onError={() => setBroken(true)}
        />
      </span>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full rounded-full bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-5" aria-hidden="true">
      <rect x="20" y="20" width="80" height="80" rx="24" fill="#061033" opacity="0.82" />
      <path d="M35 47 60 35l25 12-25 12-25-12Z" fill="#22d3ee" />
      <path d="M44 58c2 15 10 23 24 23 8 0 15-3 20-8" fill="none" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" />
      <path d="M83 59v17h17" fill="none" stroke="#d946ef" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Fotoğraf okunamadı."));
    reader.readAsDataURL(file);
  });
}

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Fotoğraf okunamadı."));
    reader.readAsDataURL(blob);
  });
}

function cropImage(src, zoom, position) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = CROP_SIZE;
      canvas.height = CROP_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Fotoğraf işlenemedi."));
        return;
      }
      const coverScale = Math.max(CROP_SIZE / image.width, CROP_SIZE / image.height) * zoom;
      const drawWidth = image.width * coverScale;
      const drawHeight = image.height * coverScale;
      const previewRatio = CROP_SIZE / PREVIEW_SIZE;
      const dx = (CROP_SIZE - drawWidth) / 2 + position.x * previewRatio;
      const dy = (CROP_SIZE - drawHeight) / 2 + position.y * previewRatio;
      ctx.clearRect(0, 0, CROP_SIZE, CROP_SIZE);
      ctx.drawImage(image, dx, dy, drawWidth, drawHeight);
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Fotoğraf kaydedilecek formata çevrilemedi."));
      }, "image/webp", 0.9);
    };
    image.onerror = () => reject(new Error("Fotoğraf yüklenemedi."));
    image.src = src;
  });
}

function getPoint(event) {
  const source = event.touches?.[0] || event.changedTouches?.[0] || event;
  return { x: source.clientX, y: source.clientY };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
