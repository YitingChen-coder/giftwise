"use client";

import { useState } from "react";

export type QuizResult = { recipient: string; budget: number; interests: string };

/** Theme tiles: a browsable start for shoppers with no idea yet. Each one prefills the form. */
export const THEMES = [
  { icon: "☕", tile: "bg-amber-100", title: "Cozy winter", text: "Loves being cozy at home in winter: warm drinks, soft blankets, slow evenings." },
  { icon: "🧶", tile: "bg-emerald-100", title: "For the hobbyist", text: "Has a hobby they put a lot of time into and likes tools or supplies that make it more fun." },
  { icon: "🎟️", tile: "bg-violet-100", title: "Experiences, not things", text: "Has enough stuff. Would rather do something memorable than own something new." },
  { icon: "🎁", tile: "bg-rose-100", title: "Under $25", text: "A small, thoughtful gift that still feels personal.", budget: 25 },
  { icon: "🍳", tile: "bg-orange-100", title: "The home cook", text: "Loves cooking and trying new recipes at home." },
  { icon: "🫖", tile: "bg-sky-100", title: "Tea & coffee lover", text: "Drinks a lot of tea and coffee and enjoys a slow morning cup." },
  { icon: "🏡", tile: "bg-lime-100", title: "Just moved", text: "Just moved into a new apartment and is still setting it up." },
  { icon: "🎮", tile: "bg-indigo-100", title: "Game night", text: "Plays video games and board games with friends." },
] as const;

const RECIPIENTS = [
  ["💞", "Partner"],
  ["👩", "Mom"],
  ["👨", "Dad"],
  ["🤝", "Friend"],
  ["👫", "Sibling"],
  ["💼", "Coworker"],
] as const;
const BUDGETS = [25, 50, 100, 200];

/** Either-or questions. Each answer becomes a plain sentence the AI (and the grounding check) can rely on. */
const QUESTIONS = [
  { q: "What do they appreciate more?", a: ["🧰", "Useful every day", "practical everyday things"], b: ["💌", "Sentimental", "sentimental keepsakes"] },
  { q: "Where are they happiest?", a: ["🛋", "Cozy at home", "cozy nights at home"], b: ["🥾", "Out and about", "being outdoors"] },
  { q: "Which sounds more like them?", a: ["☕", "Classic and reliable", "classic style"], b: ["🎲", "New and surprising", "new, surprising things"] },
  { q: "Would they rather…", a: ["🎁", "Own something", "nice things to own"], b: ["🎟", "Do something", "experiences over things"] },
  { q: "Which gift would delight them?", a: ["🍫", "A little treat", "little treats"], b: ["🎨", "Make or learn", "making and learning"] },
] as const;

export default function Inspire({
  onTheme,
  onQuizDone,
  bare,
}: {
  onTheme: (t: (typeof THEMES)[number]) => void;
  onQuizDone: (r: QuizResult) => void;
  /** Inside a container that already has its own heading. */
  bare?: boolean;
}) {
  const [step, setStep] = useState(-1); // -1 closed; 0 who; 1 budget; 2..6 questions; 7 anything else
  const [who, setWho] = useState("");
  const [budget, setBudget] = useState(50);
  const [answers, setAnswers] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const total = QUESTIONS.length + 3;

  const finish = () => {
    const name = who.toLowerCase().startsWith("my ") ? who : `My ${who.toLowerCase()}`;
    const interests = `${name} likes ${answers.join(", ")}.${extra.trim() ? ` Loves ${extra.trim()}.` : ""}`;
    onQuizDone({ recipient: who, budget, interests: interests.slice(0, 600) });
    setStep(-1);
  };

  if (step === -1) {
    return (
      <section aria-labelledby="inspire" className="space-y-3">
        {bare ? (
          <h2 id="inspire" className="sr-only">
            Quiz and gift guides
          </h2>
        ) : (
          <div>
            <h2 id="inspire" className="font-display text-2xl text-forest">
              No idea yet? Start here.
            </h2>
            <p className="text-sm text-muted">Take a 30-second quiz, or pick a gift guide to fill in the form.</p>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setAnswers([]);
            setStep(0);
          }}
          className="group relative flex w-full items-center gap-4 overflow-hidden rounded-3xl bg-forest p-5 text-left text-ivory shadow-lg shadow-forest/20 transition hover:-translate-y-0.5 sm:p-6"
        >
          <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 text-[7rem] leading-none opacity-10 transition group-hover:rotate-6">
            🎁
          </span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold text-2xl" aria-hidden>
            🤔
          </span>
          <span className="relative flex-1">
            <span className="block font-display text-xl">This or that? Gift quiz</span>
            <span className="block text-sm text-ivory/75">5 quick picks about them. We&apos;ll turn your answers into ideas.</span>
          </span>
          <span aria-hidden className="relative text-xl text-gold transition group-hover:translate-x-1">
            →
          </span>
        </button>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEMES.map((t) => (
            <li key={t.title}>
              <button
                type="button"
                onClick={() => onTheme(t)}
                className="flex h-full w-full flex-col items-start gap-2 rounded-2xl bg-white p-3.5 text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-md hover:ring-forest/40"
              >
                <span aria-hidden className={`grid h-10 w-10 place-items-center rounded-xl text-xl ${t.tile}`}>
                  {t.icon}
                </span>
                <span className="text-sm font-semibold leading-tight text-charcoal">{t.title}</span>
                <span className="line-clamp-2 text-xs leading-snug text-muted">{t.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const progress = (
    <div className="flex items-center justify-between gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15" aria-hidden>
        <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <span className="text-xs text-ivory/70">
        {step + 1} / {total}
      </span>
      <button type="button" onClick={() => setStep(-1)} className="text-xs text-ivory/70 underline-offset-2 hover:underline">
        Close
      </button>
    </div>
  );

  let body: React.ReactNode;
  if (step === 0) {
    body = (
      <>
        <h2 className="font-display text-2xl">Who is it for?</h2>
        <div className="flex flex-wrap gap-2">
          {RECIPIENTS.map(([icon, r]) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setWho(r);
                setStep(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20"
            >
              <span aria-hidden>{icon}</span> {r}
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 1) {
    body = (
      <>
        <h2 className="font-display text-2xl">What&apos;s your budget?</h2>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <button key={b} type="button" onClick={() => {
                setBudget(b);
                setStep(2);
              }} className="rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/20">
              up to ${b}
            </button>
          ))}
        </div>
      </>
    );
  } else if (step < QUESTIONS.length + 2) {
    const q = QUESTIONS[step - 2];
    const pick = (phrase: string) => {
      setAnswers((a) => [...a.slice(0, step - 2), phrase]);
      setStep(step + 1);
    };
    body = (
      <>
        <h2 className="font-display text-2xl">{q.q}</h2>
        <div className="grid grid-cols-2 gap-3">
          {[q.a, q.b].map(([icon, label, phrase]) => (
            <button
              key={label}
              type="button"
              onClick={() => pick(phrase)}
              className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 px-3 py-6 text-center transition hover:-translate-y-0.5 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span className="text-3xl" aria-hidden>
                {icon}
              </span>
              <span className="text-sm font-semibold">{label}</span>
            </button>
          ))}
        </div>
      </>
    );
  } else {
    body = (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          finish();
        }}
        className="space-y-4"
      >
        <h2 className="font-display text-2xl">Anything they love? (optional)</h2>
        <label className="block">
          <span className="sr-only">Anything they love</span>
          <input
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            maxLength={200}
            autoFocus
            placeholder="e.g. jazz, their dog, Japanese food"
            className="w-full rounded-full bg-white px-5 py-3 text-charcoal placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-gold"
          />
        </label>
        <button type="submit" className="w-full rounded-full bg-gold px-6 py-3 font-semibold text-forest transition hover:brightness-105 sm:w-auto">
          ✦ Show my gift ideas
        </button>
      </form>
    );
  }

  return (
    <section aria-label="Gift quiz" className="space-y-5 rounded-3xl bg-forest p-5 text-ivory shadow-xl animate-[rise_.3s_ease-out] sm:p-8">
      {progress}
      {body}
      {step > 0 && (
        <button type="button" onClick={() => setStep(step - 1)} className="text-xs text-ivory/70 hover:text-ivory">
          ← Back
        </button>
      )}
    </section>
  );
}
