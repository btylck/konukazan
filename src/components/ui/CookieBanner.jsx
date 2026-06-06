import { Cookie, Settings } from "lucide-react";
import { useState } from "react";

const COOKIE_KEY = "konukazan-cookie-choice-v1";

export function CookieBanner() {
  const [visible, setVisible] = useState(() => {
    try {
      return !localStorage.getItem(COOKIE_KEY);
    } catch {
      return false;
    }
  });
  const [customizing, setCustomizing] = useState(false);
  const [preferences, setPreferences] = useState({
    necessary: true,
    analytics: true,
    personalization: true,
  });

  function save(choice, nextPreferences = preferences) {
    try {
      localStorage.setItem(COOKIE_KEY, JSON.stringify({
        choice,
        preferences: nextPreferences,
        savedAt: new Date().toISOString(),
      }));
    } catch {
      // Consent UI should never block the app if storage is unavailable.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <section className="kk-cookie-banner" aria-label="Cookie kullanımı">
      <div className="kk-cookie-copy">
        <div className="kk-cookie-title">
          <Cookie size={19} />
          <h2>Cookie Kullanımı</h2>
        </div>
        <p>
          Size en iyi deneyimi sunmak, oturumunuzu korumak ve KonuKazan kullanımını geliştirmek için çerezler kullanıyoruz.
          Çerezleri kabul ederek Gizlilik Politikası ve Çerez Politikası koşullarını kabul etmiş olursunuz.
        </p>
        {customizing ? (
          <div className="kk-cookie-options">
            <label><input type="checkbox" checked disabled /> Zorunlu çerezler</label>
            <label><input type="checkbox" checked={preferences.analytics} onChange={(event) => setPreferences((current) => ({ ...current, analytics: event.target.checked }))} /> Analitik</label>
            <label><input type="checkbox" checked={preferences.personalization} onChange={(event) => setPreferences((current) => ({ ...current, personalization: event.target.checked }))} /> Kişiselleştirme</label>
          </div>
        ) : (
          <p className="kk-cookie-more">Daha fazla bilgi için Çerez Politikası sayfasını inceleyebilirsiniz.</p>
        )}
      </div>
      <div className="kk-cookie-actions">
        <button type="button" className="kk-cookie-button ghost" onClick={() => setCustomizing((value) => !value)}>
          <Settings size={15} /> Özelleştir
        </button>
        <button type="button" className="kk-cookie-button ghost" onClick={() => save("rejected", { necessary: true, analytics: false, personalization: false })}>
          Reddet
        </button>
        <button type="button" className="kk-cookie-button primary" onClick={() => save("accepted", { necessary: true, analytics: true, personalization: true })}>
          Kabul Et
        </button>
      </div>
    </section>
  );
}
