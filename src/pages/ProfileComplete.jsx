import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";
import { ProfilePhoto } from "../components/ui/ProfilePhoto";
import { brandConfig } from "../config/brand";
import { turkeyLocations } from "../data/turkeyLocations";
import { hasAuthSession, isLocalUsernameTaken, updateLocalUserMetadata } from "../lib/supabaseAuth";
import { updateProfileFields, validateProfileUsername } from "../lib/supabaseDb";
import { normalizeUsername, validateDisplayName, validateUsername } from "../utils/profileValidation";

const gradeOptions = ["5. s\u0131n\u0131f", "6. s\u0131n\u0131f", "7. s\u0131n\u0131f", "8. s\u0131n\u0131f", "9. s\u0131n\u0131f", "10. s\u0131n\u0131f"];
const goalOptions = [
  { value: "LGS", label: "LGS" },
  { value: "Yaz\u0131l\u0131", label: "Yaz\u0131l\u0131" },
  { value: "Genel tekrar", label: "Genel tekrar" },
];

function normalizeGoal(goal) {
  const value = String(goal || "").toLocaleLowerCase("tr");
  if (value.includes("yaz")) return "Yaz\u0131l\u0131";
  if (value.includes("tekrar")) return "Genel tekrar";
  return "LGS";
}

export function ProfileComplete({ game }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: game.state.displayName || (game.state.name !== brandConfig.defaultStudentName ? game.state.name : ""),
    username: game.state.username && game.state.username !== brandConfig.defaultUsername ? game.state.username : "",
    grade: game.state.grade || "8. s\u0131n\u0131f",
    goal: normalizeGoal(game.state.goal),
    city: game.state.city || "",
    district: game.state.district || "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isDemo = useMemo(() => String(game.state.userId || "").startsWith("demo-"), [game.state.userId]);
  const completed = Boolean(game.state.profileCompleted);
  const districtOptions = useMemo(
    () => turkeyLocations.find((item) => item.name === form.city)?.districts || [],
    [form.city],
  );

  useEffect(() => {
    document.body.classList.add("theme-light");
    return () => document.body.classList.remove("theme-light");
  }, []);

  if (!hasAuthSession()) return <Navigate to="/login" replace />;
  if (completed && !isDemo) return <Navigate to="/app/dashboard" replace />;

  function updateField(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "city" ? { district: "" } : {}),
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    const displayName = form.displayName.trim();
    const username = normalizeUsername(form.username);
    const validation = validateDisplayName(displayName) || validateUsername(username);
    if (validation) {
      setError(validation);
      return;
    }
    if (!form.city) {
      setError("L\u00fctfen il se\u00e7.");
      return;
    }
    if (!form.district) {
      setError("L\u00fctfen il\u00e7e se\u00e7.");
      return;
    }
    if (isLocalUsernameTaken(username, game.state.userId)) {
      setError("Bu kullan\u0131c\u0131 ad\u0131 al\u0131nm\u0131\u015f. Ba\u015fka bir kullan\u0131c\u0131 ad\u0131 dene.");
      return;
    }

    setSaving(true);
    try {
      if (!String(game.state.userId || "").startsWith("local-") && !isDemo && game.state.userId) {
        const usernameCheck = await validateProfileUsername(username, game.state.userId);
        if (usernameCheck && !usernameCheck.ok) {
          setError(usernameCheck.message || "Bu kullan\u0131c\u0131 ad\u0131 al\u0131nm\u0131\u015f. Ba\u015fka bir kullan\u0131c\u0131 ad\u0131 dene.");
          setSaving(false);
          return;
        }
        await updateProfileFields(game.state, {
          displayName,
          name: displayName,
          username,
          grade: form.grade,
          goal: form.goal,
          city: form.city,
          district: form.district,
          profileImage: game.state.profileImage || "",
          profileCompleted: true,
        });
      }

      const profile = {
        displayName,
        name: displayName,
        firstName: displayName.slice(0, 20),
        lastName: "",
        username,
        profileLink: `@${username}`,
        grade: form.grade,
        goal: form.goal,
        city: form.city,
        district: form.district,
        profileImage: game.state.profileImage || "",
        avatarStyle: game.state.profileImage ? "photo" : "default",
        profileCompleted: true,
      };

      updateLocalUserMetadata(game.state.userId, {
        name: displayName,
        full_name: displayName,
        displayName,
        display_name: displayName,
        firstName: displayName.slice(0, 10),
        first_name: displayName.slice(0, 10),
        lastName: "",
        last_name: "",
        username,
        grade: form.grade,
        goal: form.goal,
        city: form.city,
        district: form.district,
        avatar_url: profile.profileImage,
        profileCompleted: true,
        profile_completed: true,
      });
      game.saveProfile(profile);
      navigate("/app/dashboard", { replace: true });
    } catch (saveError) {
      const message = String(saveError?.message || "");
      setError(message.includes("duplicate") || message.includes("username") ? "Bu kullan\u0131c\u0131 ad\u0131 al\u0131nm\u0131\u015f. Ba\u015fka bir kullan\u0131c\u0131 ad\u0131 dene." : "Profilin kaydedilemedi, tekrar dene.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="theme-light kk-paper-page grid min-h-dvh place-items-center overflow-hidden px-5 py-8 text-neutral-950">
      <section className="w-full max-w-5xl rounded-[1.45rem] border border-stone-200 bg-[#fbfaf6] p-5 shadow-xl shadow-neutral-950/8 md:p-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <aside className="relative overflow-hidden rounded-[1.25rem] border border-neutral-800 bg-neutral-950 p-6 text-[#f2eee8] shadow-xl shadow-neutral-950/12">
            <Logo />
            <div className="relative z-10 mt-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-sm font-black">
                <Sparkles size={16} /> Ki\u015fisel \u00e7al\u0131\u015fma rotas\u0131
              </div>
              <h1 className="mt-5 font-serif text-4xl font-bold leading-tight tracking-normal md:text-5xl">Profilini olu\u015ftural\u0131m</h1>
              <p className="mt-4 max-w-lg font-bold leading-7 text-[#d8d2c8]">
                KonuKazan seni tan\u0131s\u0131n, g\u00fcnl\u00fck rotan\u0131 ki\u015fiselle\u015ftirsin ve ana sayfada ad\u0131nla kar\u015f\u0131las\u0131n.
              </p>
              <div className="mt-7 grid gap-3">
                {["Ad\u0131nla kar\u015f\u0131lama", "S\u0131n\u0131f\u0131na g\u00f6re i\u00e7erik", "\u0130line g\u00f6re topluluk verisi"].map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/8 p-4 font-black">
                    <CheckCircle2 size={20} /> {item}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <form onSubmit={submit} className="min-w-0">
            <div className="flex flex-col items-center gap-3 text-center">
              <ProfilePhoto game={game} size="lg" editable className="border-stone-200" />
              <p className="text-sm font-bold text-stone-500">Profil foto\u011fraf\u0131 iste\u011fe ba\u011fl\u0131. Yoksa KonuKazan avatar\u0131 kullan\u0131l\u0131r.</p>
            </div>

            <div className="mt-7 grid gap-4">
              <label className="block">
                <span className="text-sm font-black text-stone-600">G\u00f6r\u00fcnen ad</span>
                <input
                  value={form.displayName}
                  maxLength={20}
                  onChange={(event) => updateField("displayName", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400 placeholder:text-stone-400"
                  placeholder="\u00d6rn. Batu"
                />
              </label>

              <label className="block">
                <span className="text-sm font-black text-stone-600">Kullan\u0131c\u0131 ad\u0131</span>
                <input
                  value={form.username}
                  maxLength={10}
                  onChange={(event) => updateField("username", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400 placeholder:text-stone-400"
                  placeholder="batu_lgs"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-black text-stone-600">S\u0131n\u0131f</span>
                  <select
                    value={form.grade}
                    onChange={(event) => updateField("grade", event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400"
                  >
                    {gradeOptions.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>

                <label className="block">
                  <span className="text-sm font-black text-stone-600">Hedef</span>
                  <select
                    value={form.goal}
                    onChange={(event) => updateField("goal", event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400"
                  >
                    {goalOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-black text-stone-600">\u0130l</span>
                  <select
                    value={form.city}
                    onChange={(event) => updateField("city", event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400"
                  >
                    <option value="">\u0130l se\u00e7</option>
                    {turkeyLocations.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
                  </select>
                </label>

                <label className="block">
                  <span className="text-sm font-black text-stone-600">\u0130l\u00e7e</span>
                  <select
                    value={form.district}
                    onChange={(event) => updateField("district", event.target.value)}
                    disabled={!form.city}
                    className="mt-2 w-full rounded-2xl border border-stone-200 bg-[#fcfbf8] p-4 font-bold text-neutral-950 outline-neutral-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">{form.city ? "\u0130l\u00e7e se\u00e7" : "\u00d6nce il se\u00e7"}</option>
                    {districtOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
              </div>

              {error ? <p className="rounded-2xl bg-rose-50 p-3 text-sm font-black text-rose-700">{error}</p> : null}

              <PrimaryButton type="submit" disabled={saving} className="w-full" icon={ArrowRight}>
                {saving ? "Profil kaydediliyor..." : "Devam et"}
              </PrimaryButton>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}
