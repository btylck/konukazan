import { Lock, Sparkles, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePlan } from "../../hooks/usePlan";
import { canUseFeature, getUserPlan, lockedFeatureMessage, PLUS_COIN_COST } from "../../lib/plans";

export function PremiumBadge({ user, compact = false }) {
  const plan = getUserPlan(user);
  return (
    <span className={"kk-plus-badge " + (plan.isPlus ? "is-plus" : "is-free") + (compact ? " is-compact" : "")}>
      {plan.isPlus ? <Star size={compact ? 13 : 15} fill="currentColor" /> : null}
      {plan.isPlus ? "KonuKazan+" : "Ücretsiz"}
    </span>
  );
}

export function PlanStatusCard({ game, variant = "dashboard" }) {
  const navigate = useNavigate();
  const plan = usePlan(game.state);
  const isProfile = variant === "profile";
  return (
    <section className={"kk-plus-status-card " + (plan.isPlus ? "is-plus" : "is-free") + (isProfile ? " is-profile" : "")}>
      <div className="kk-plus-status-head">
        <div>
          <p>{isProfile ? "Üyelik bilgisi" : "Üyelik Planın"}</p>
          <h2>{plan.isPlus ? "KonuKazan+" : "Ücretsiz"}</h2>
        </div>
        <PremiumBadge user={game.state} />
      </div>
      <p className="kk-plus-status-copy">
        {plan.isPlus
          ? "KonuKazan+ aktif. Sınırsız test, AI koç ve gelişmiş analizler açık."
          : `${PLUS_COIN_COST} coin ile 1 aylık Plus açabilirsin. Coinler gerçek parayla satılmaz, çalışarak kazanılır.`}
      </p>
      {isProfile && plan.isPlus ? (
        <div className="kk-plus-date-grid">
          <span>Başlangıç: {formatPlanDate(plan.plusStartedAt)}</span>
          <span>Bitiş: {formatPlanDate(plan.plusExpiresAt)}</span>
        </div>
      ) : null}
      {!plan.isPlus ? (
        <p className="kk-plus-usage">Bugünkü test hakkı: {plan.usageLabel}</p>
      ) : null}
      <button type="button" className="kk-plus-status-action" onClick={() => navigate("/app/plus")}>
        {plan.isPlus ? "Plus Özelliklerini Gör" : `${PLUS_COIN_COST} Coin ile Geç`}
      </button>
    </section>
  );
}

export function UpgradeModal({ featureLabel = "Bu özellik", onClose }) {
  const navigate = useNavigate();
  const message = lockedFeatureMessage(featureLabel);
  function upgrade() {
    onClose?.();
    navigate("/app/plus");
  }
  return (
    <div className="kk-upgrade-modal-backdrop" role="presentation">
      <section className="kk-upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
        <div className="kk-upgrade-icon"><Lock size={24} /></div>
        <p className="kk-plus-kicker">KonuKazan+</p>
        <h2 id="upgrade-title">{message.title}</h2>
        <p>{message.description}</p>
        <div className="kk-upgrade-actions">
          <button type="button" className="kk-plus-primary" onClick={upgrade}>{PLUS_COIN_COST} Coin ile Aç</button>
          <button type="button" className="kk-plus-secondary" onClick={onClose}>Şimdilik devam et</button>
        </div>
      </section>
    </div>
  );
}

export function LockedFeature({ game, featureKey, featureLabel, children, className = "" }) {
  const locked = !canUseFeature(game.state, featureKey);
  const navigate = useNavigate();
  if (!locked) return children;
  const openPlus = () => navigate(`/app/plus?feature=${encodeURIComponent(featureKey)}`);
  return (
    <div
      role="button"
      tabIndex={0}
      className={"kk-locked-feature " + className}
      onClick={openPlus}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPlus();
        }
      }}
    >
      <div className="kk-locked-feature-blur">{children}</div>
      <div className="kk-locked-feature-lock"><Lock size={17} /> {featureLabel || "KonuKazan+ ile açılır"}</div>
    </div>
  );
}

export function PlusFeaturePill({ children }) {
  return <span className="kk-plus-feature-pill"><Sparkles size={14} /> {children}</span>;
}

function formatPlanDate(value) {
  if (!value) return "Yok";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Yok";
  return date.toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
}
