import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Dices,
  HelpCircle,
  MessageCircle,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';

type ExperienceId = 'this-or-that' | 'guess-my-answer' | 'dice' | 'daily';

const THIS_OR_THAT_PROMPTS: { a: string; b: string }[] = [
  { a: 'পদ্মার পাড়ে সূর্যাস্ত', b: 'ক্যাফেতে কফি আড্ডা' },
  { a: 'বৃষ্টিতে খিচুড়ি', b: 'শীতের সকালে পিঠা' },
  { a: 'বই পড়া', b: 'সিনেমা দেখা' },
  { a: 'সকালের হাঁটা', b: 'রাতের নীরবতা' },
  { a: 'পাহাড় ভ্রমণ', b: 'সমুদ্র সৈকত' },
  { a: 'চা', b: 'কফি' },
];

const GUESS_PROMPTS: { question: string; options: string[] }[] = [
  {
    question: 'আমার প্রিয় অবসর সময় কোনটি?',
    options: ['গান শোনা', 'বন্ধুদের সাথে আড্ডা', 'নতুন কিছু শেখা', 'ছবি তোলা'],
  },
  {
    question: 'রাজশাহীর কোন সময়টা আমার সবচেয়ে পছন্দের?',
    options: ['বর্ষাকাল', 'শীতের সকাল', 'বসন্তের বিকেল', 'আমের মৌসুম'],
  },
  {
    question: 'প্রথম আড্ডায় আমি কী বেছে নেব?',
    options: ['রাস্তার ধারের চা', 'কফি শপ', 'পদ্মার পাড়', 'বইমেলা ঘুরে দেখা'],
  },
  {
    question: 'কোন ধরনের গান আমার মন ভালো করে দেয়?',
    options: ['বাংলা ব্যান্ড', 'রবীন্দ্র/নজরুল', 'লো-ফাই ইনস্ট্রুমেন্টাল', 'হালকা অ্যাকোস্টিক'],
  },
];

const DICE_STARTERS: string[] = [
  'রাজশাহীর এমন একটা জায়গার নাম বলুন যেখানে বারবার যেতে ইচ্ছে করে।',
  'কোন ছোট্ট মুহূর্তটা আজ আপনার মন ভালো করে দিয়েছে?',
  'শেষবার কোন বই, মুভি বা গান আপনাকে অনেক ভাবিয়েছিল?',
  'একটা সম্পূর্ণ ফ্রি দিন পেলে কীভাবে কাটাবেন?',
  'আপনার প্রিয় রাস্তার খাবার বা ক্যাফে কোনটি?',
  'নতুন মানুষের সাথে পরিচিত হলে প্রথমে কী জিজ্ঞাসা করতে ভালো লাগে?',
  'আগামী ৬ মাসে কোন একটি নতুন জিনিস শিখতে চান?',
  'বৃষ্টির দিনে আপনার সবচেয়ে প্রিয় প্ল্যান কী?',
];

const DAILY_CHALLENGES: string[] = [
  'আজ একজন সংযুক্ত বন্ধুকে একটা ছোট্ট ইতিবাচক বার্তা পাঠান।',
  'আজ আপনার পছন্দের একটি রাজশাহী মুহূর্তের কথা কারও সাথে শেয়ার করুন।',
  'নতুন কারও সাথে কথা শুরু করতে Today-এর Conversation Dice ব্যবহার করুন।',
  'একজন পুরনো কানেকশনের খোঁজ নিন—“কেমন আছেন?” বললেই শুরু হয় সুন্দর আড্ডা।',
  'আজ আপনার প্রিয় একটি গান বা বইয়ের নাম চ্যাটে সুপারিশ করুন।',
  'একটি This or That প্রশ্ন পাঠিয়ে আপনার বন্ধুর পছন্দ জেনে নিন।',
  'আজ একজনের উত্তরের প্রতি আন্তরিক আগ্রহ নিয়ে ফলো-আপ প্রশ্ন করুন।',
];

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDailyIndex(): number {
  const key = getTodayKey();
  let sum = 0;
  for (let i = 0; i < key.length; i++) {
    sum += key.charCodeAt(i) * (i + 1);
  }
  return sum % DAILY_CHALLENGES.length;
}

const DAILY_STORAGE_PREFIX = 'rc_daily_challenge_done_';

export function RcIcebreakers({ canChat }: { canChat: boolean }) {
  const [active, setActive] = useState<ExperienceId | null>(null);
  const [totIndex, setTotIndex] = useState(0);
  const [totPick, setTotPick] = useState<'a' | 'b' | null>(null);
  const [guessIndex, setGuessIndex] = useState(0);
  const [guessPick, setGuessPick] = useState<string | null>(null);
  const [diceIndex, setDiceIndex] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dailyDone, setDailyDone] = useState(false);

  const todayKey = getTodayKey();
  const dailyText = DAILY_CHALLENGES[getDailyIndex()];

  useEffect(() => {
    try {
      setDailyDone(window.localStorage.getItem(`${DAILY_STORAGE_PREFIX}${todayKey}`) === '1');
    } catch {
      setDailyDone(false);
    }
  }, [todayKey]);

  const toggleDailyDone = () => {
    const next = !dailyDone;
    setDailyDone(next);
    try {
      if (next) {
        window.localStorage.setItem(`${DAILY_STORAGE_PREFIX}${todayKey}`, '1');
      } else {
        window.localStorage.removeItem(`${DAILY_STORAGE_PREFIX}${todayKey}`);
      }
    } catch {
      // Non-critical preference storage
    }
  };

  const handleCopy = (text: string) => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  const handleRollDice = () => {
    setRolling(true);
    setCopied(false);
    window.setTimeout(() => {
      setDiceIndex((prev) => {
        if (DICE_STARTERS.length <= 1) return 0;
        let next = Math.floor(Math.random() * DICE_STARTERS.length);
        if (next === prev) next = (prev + 1) % DICE_STARTERS.length;
        return next;
      });
      setRolling(false);
    }, 260);
  };

  const cards: {
    id: ExperienceId;
    title: string;
    subtitle: string;
    icon: typeof Shuffle;
  }[] = [
    {
      id: 'this-or-that',
      title: 'This or That',
      subtitle: 'দুটি পছন্দের মধ্যে একটি বাছুন',
      icon: Shuffle,
    },
    {
      id: 'guess-my-answer',
      title: 'Guess My Answer',
      subtitle: 'নিজের উত্তর বেছে প্রশ্ন পাঠান',
      icon: HelpCircle,
    },
    {
      id: 'dice',
      title: 'Conversation Dice',
      subtitle: 'নতুন আড্ডার প্রশ্ন তুলুন',
      icon: Dices,
    },
    {
      id: 'daily',
      title: 'Daily Challenge',
      subtitle: dailyDone ? 'আজকের চ্যালেঞ্জ সম্পন্ন' : 'আজকের ছোট্ট চ্যালেঞ্জ',
      icon: Trophy,
    },
  ];

  const currentTot = THIS_OR_THAT_PROMPTS[totIndex];
  const currentGuess = GUESS_PROMPTS[guessIndex];
  const currentDice = DICE_STARTERS[diceIndex];

  const shareText = (() => {
    if (active === 'this-or-that') {
      const picked = totPick === 'a' ? currentTot.a : totPick === 'b' ? currentTot.b : null;
      return picked
        ? `This or That: ${currentTot.a} নাকি ${currentTot.b}? আমার পছন্দ: ${picked}! আপনার কোনটি?`
        : `This or That: ${currentTot.a} নাকি ${currentTot.b}? আপনার পছন্দ কোনটি?`;
    }
    if (active === 'guess-my-answer') {
      return `Guess My Answer: ${currentGuess.question} (${currentGuess.options.join(' / ')})`;
    }
    if (active === 'dice') {
      return currentDice;
    }
    return dailyText;
  })();

  return (
    <section className="space-y-3" aria-label="ইন্টার‍্যাক্টিভ কথোপকথন অভিজ্ঞতা">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#C90016]" />
          <h2 className="text-[16px] font-bold text-[#18181B]">আড্ডা শুরু করুন</h2>
        </div>
        {active && (
          <button
            type="button"
            onClick={() => {
              setActive(null);
              setCopied(false);
            }}
            className="text-[12.5px] font-semibold text-[#52525B] hover:text-[#18181B]"
          >
            বন্ধ করুন
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ id, title, subtitle, icon: Icon }) => {
          const isOpen = active === id;
          return (
            <button
              key={id}
              type="button"
              aria-expanded={isOpen}
              onClick={() => {
                setActive(isOpen ? null : id);
                setCopied(false);
              }}
              className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                isOpen
                  ? 'border-[#C90016] bg-[#FFF8F8]'
                  : 'border-[#E7E4DF] bg-white hover:border-[#C90016]/45'
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                  isOpen
                    ? 'border-[#C90016] bg-[#C90016] text-white'
                    : 'border-[#F3DCE0] bg-[#FFF7F7] text-[#C90016] group-hover:bg-[#C90016] group-hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
              </span>
              <p className="font-brand mt-3 text-[14px] font-bold text-[#18181B]">
                {title}
              </p>
              <p className="mt-0.5 text-[12px] text-[#71717A]">{subtitle}</p>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="rounded-2xl border border-[#EFE3E5] bg-white p-5">
          {active === 'this-or-that' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-brand text-[16px] font-bold text-[#18181B]">
                  This or That
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setTotIndex((i) => (i + 1) % THIS_OR_THAT_PROMPTS.length);
                    setTotPick(null);
                    setCopied(false);
                  }}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#DFDBD5] px-3 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  পরেরটি
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(['a', 'b'] as const).map((side) => {
                  const selected = totPick === side;
                  return (
                    <button
                      key={side}
                      type="button"
                      onClick={() => setTotPick(side)}
                      className={`rounded-xl border px-4 py-3.5 text-center text-[14.5px] font-semibold transition-colors ${
                        selected
                          ? 'border-[#C90016] bg-[#C90016] text-white'
                          : 'border-[#E7E4DF] bg-[#FAF9F7] text-[#18181B] hover:border-[#C90016]/50'
                      }`}
                    >
                      {currentTot[side]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {active === 'guess-my-answer' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-brand text-[16px] font-bold text-[#18181B]">
                  Guess My Answer
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setGuessIndex((i) => (i + 1) % GUESS_PROMPTS.length);
                    setGuessPick(null);
                    setCopied(false);
                  }}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-lg border border-[#DFDBD5] px-3 text-[12.5px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  অন্য প্রশ্ন
                </button>
              </div>
              <p className="text-[15px] font-semibold text-[#18181B]">
                {currentGuess.question}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {currentGuess.options.map((opt) => {
                  const selected = guessPick === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setGuessPick(opt)}
                      className={`rounded-xl border px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors ${
                        selected
                          ? 'border-[#C90016] bg-[#FDF2F3] text-[#C90016]'
                          : 'border-[#E7E4DF] bg-[#FAF9F7] text-[#18181B] hover:border-[#C90016]/50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {guessPick && (
                <p className="text-[12.5px] text-[#52525B]">
                  আপনার নির্বাচিত উত্তর: <strong className="text-[#18181B]">{guessPick}</strong> (কপি করা প্রশ্নে আপনার উত্তর গোপন থাকবে।)
                </p>
              )}
            </div>
          )}

          {active === 'dice' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-brand text-[16px] font-bold text-[#18181B]">
                  Conversation Dice
                </h3>
                <button
                  type="button"
                  onClick={handleRollDice}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-[#C90016] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#A80012]"
                >
                  <Dices className={`h-3.5 w-3.5 ${rolling ? 'animate-spin' : ''}`} />
                  রোল করুন
                </button>
              </div>
              <p className="rounded-xl border border-[#EFECE8] bg-[#FAF9F7] p-4 text-[15px] leading-[1.6] font-medium text-[#18181B]">
                “{currentDice}”
              </p>
            </div>
          )}

          {active === 'daily' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-brand text-[16px] font-bold text-[#18181B]">
                  Daily Challenge
                </h3>
                <span className="text-[12px] font-medium text-[#71717A] tabular-nums">
                  {todayKey}
                </span>
              </div>
              <p className="rounded-xl border border-[#EFECE8] bg-[#FAF9F7] p-4 text-[15px] leading-[1.6] font-medium text-[#18181B]">
                {dailyText}
              </p>
              <button
                type="button"
                onClick={toggleDailyDone}
                className={`inline-flex h-[38px] items-center gap-1.5 rounded-xl px-4 text-[13px] font-semibold transition-colors ${
                  dailyDone
                    ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                    : 'border border-[#DFDBD5] bg-white text-[#18181B] hover:border-[#C90016] hover:text-[#C90016]'
                }`}
              >
                <Check className="h-4 w-4" />
                {dailyDone ? 'আজকের চ্যালেঞ্জ সম্পন্ন' : 'সম্পন্ন হিসেবে চিহ্নিত করুন'}
              </button>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EFECE8] pt-3.5">
            <button
              type="button"
              onClick={() => handleCopy(shareText)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-[#DFDBD5] bg-white px-4 text-[13px] font-semibold text-[#18181B] hover:bg-[#FAF9F7]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'কপি হয়েছে' : 'প্রশ্ন কপি করুন'}
            </button>
            {canChat && (
              <Link
                to="/connect/connections?tab=chats"
                className="inline-flex h-[38px] items-center gap-1.5 rounded-xl bg-[#C90016] px-4 text-[13px] font-semibold text-white hover:bg-[#A80012]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                চ্যাটে পাঠান
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
