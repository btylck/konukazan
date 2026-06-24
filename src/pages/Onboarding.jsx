import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { subjects } from "../data/subjects";
import { PrimaryButton } from "../components/ui/Buttons";
import { Logo } from "../components/ui/Logo";

export function Onboarding({ game }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const screens = [
    { key: "grade", title: "Hangi sınıftasın?", options: ["5. sınıf", "6. sınıf", "7. sınıf", "8. sınıf", "9. sınıf", "10. sınıf"] },
    { key: "goal", title: "Hedefin ne?", options: ["Yazılılara hazırlanmak", "LGS'ye hazırlanmak", "Konu eksiğimi kapatmak", "Günlük tekrar yapmak", "Test çözme alışkanlığı kazanmak"] },
    { key: "dailyGoal", title: "Günlük hedefin kaç görev?", options: ["1 görev", "2 görev", "3 görev", "5 görev", "7 görev"] },
    { key: "firstLesson", title: "İlk dersin ne olsun?", options: subjects.map((subject) => subject.name) },
    { key: "ready", title: "Hazırsın!", options: ["İlk görevini tamamla, 50 XP kazan ve serini başlat."] },
  ];
  const current = screens[step];

  function choose(option) {
    setAnswers({ ...answers, [current.key]: option });
    if (step < screens.length - 1) setStep(step + 1);
  }

  function finish() {
    game.saveProfile({
      grade: answers.grade || game.state.grade,
      goal: answers.goal || game.state.goal,
      dailyGoal: Number.parseInt(answers.dailyGoal, 10) || 3,
    });
    navigate("/app/dashboard");
  }

  return (
    <main className="grid min-h-screen place-items-center px-5 py-10">
      <div className="w-full max-w-2xl rounded-[2rem] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-black text-blue-700">{step + 1}/5</span>
        </div>
        <div className="mt-8 h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all" style={{ width: `${((step + 1) / screens.length) * 100}%` }} />
        </div>
        <h1 className="mt-8 text-4xl font-black">{current.title}</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {current.options.map((option, index) => (
            <button key={option} onClick={() => step === screens.length - 1 ? finish() : choose(option)} className={`button-pop rounded-3xl border-2 p-5 text-left font-black ${index === 0 ? "border-blue-400 bg-blue-50 text-blue-700" : "border-slate-100 bg-slate-50"}`}>
              {option}
            </button>
          ))}
        </div>
        <PrimaryButton onClick={step === screens.length - 1 ? finish : () => setStep(step + 1)} className="mt-6 w-full">
          {step === screens.length - 1 ? "KonuKazan'a Başla" : "Devam"}
        </PrimaryButton>
      </div>
    </main>
  );
}
