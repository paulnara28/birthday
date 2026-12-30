import { useState } from 'react';
import { ArrowDown, ArrowRight, Check, Grid2x2, HelpCircle, RotateCcw, X } from 'lucide-react';
import type { GalleryItem, QuizQuestion } from '../types';
import { launchConfetti } from '../lib/confetti';
import { BotanicalDivider } from './BotanicalDivider';
import { SectionLabel } from './SectionLabel';
import { MemoryMatchingGame } from './MemoryMatchingGame';
import { ScrollReveal } from './ScrollEffects';
import { useLanguage } from '../lib/i18n';

interface QuizSectionProps {
  questions: QuizQuestion[];
  gallery?: GalleryItem[];
  senderName: string;
}

export function QuizSection({ questions, gallery = [], senderName }: QuizSectionProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'quiz' | 'memory'>('quiz');
  const [step, setStep] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = questions[step];
  const answered = selectedOption !== null;
  const isCorrect = answered && current && selectedOption === current.correctIndex;

  const handleSelect = (idx: number) => {
    if (answered || !current) return;
    setSelectedOption(idx);
    if (idx === current.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (step + 1 >= questions.length) {
      setFinished(true);
      if (score >= Math.ceil(questions.length * 0.6)) {
        launchConfetti(2200, 85);
      }
      return;
    }
    setStep((prev) => prev + 1);
    setSelectedOption(null);
  };

  const handleReset = () => {
    setStep(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  const ratio = questions.length > 0 ? score / questions.length : 0;
  const closingMessage =
    ratio === 1
      ? t.quiz.perfectMsg(senderName)
      : ratio >= 0.6
        ? t.quiz.goodMsg
        : t.quiz.lowMsg;

  return (
    <section id="kuis" className="cotton-paper scroll-mt-20 border-t border-[#EFE0DC] py-16 sm:py-24">
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        <ScrollReveal variant="fade-up" className="text-center">
          <SectionLabel>{t.quiz.badge}</SectionLabel>
          <h2 className="heading-editorial mt-2 pb-1 text-[1.65rem] font-semibold leading-[1.2] sm:text-[2.45rem]">
            {t.quiz.title}
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-[13.5px] leading-relaxed text-[#66524F] sm:mt-3 sm:text-base">
            {t.quiz.subtitle}
          </p>
          <div className="mt-5">
            <BotanicalDivider />
          </div>

          {/* Mode Switcher: Kuis Kenangan vs Memory Matching */}
          <div
            role="tablist"
            aria-label={t.quiz.modeAria}
            className="mx-auto mt-6 grid w-full max-w-xs grid-cols-2 items-center gap-1 rounded-full border border-[#EFE0DC] bg-white p-1 shadow-xs sm:mt-7 sm:inline-flex sm:w-auto sm:max-w-none"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'quiz'}
              onClick={() => setMode('quiz')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition sm:px-4 ${
                mode === 'quiz'
                  ? 'bg-[#BE4B6C] text-white shadow-xs'
                  : 'text-[#66524F] hover:text-[#BE4B6C]'
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.quiz.modeQuiz}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'memory'}
              onClick={() => setMode('memory')}
              className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition sm:px-4 ${
                mode === 'memory'
                  ? 'bg-[#BE4B6C] text-white shadow-xs'
                  : 'text-[#66524F] hover:text-[#BE4B6C]'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.quiz.modeMemory}</span>
            </button>
          </div>
        </ScrollReveal>

        <ScrollReveal variant="scale" delay={100} duration={800}>
        <div className="pressed-frame mt-6 rounded-[20px] border border-[#EFE0DC] bg-[#FFFFFF] p-4 sm:mt-8 sm:rounded-[22px] sm:p-8">
          {mode === 'memory' ? (
            <MemoryMatchingGame gallery={gallery} />
          ) : questions.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#8B7470]">
              {t.quiz.empty(senderName)}
            </p>
          ) : !finished && current ? (
            <>
              <div className="flex items-center justify-between text-xs text-[#8B7470] tabular-nums">
                <span>{t.quiz.progress(step + 1, questions.length)}</span>
                <span>{t.quiz.scoreLabel(score)}</span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F5E6EA]">
                <div
                  className="h-full rounded-full bg-[#C8984E] transition-all duration-300"
                  style={{ width: `${((step + (answered ? 1 : 0)) / questions.length) * 100}%` }}
                />
              </div>

              <h3 className="mt-5 font-serif text-[1.35rem] font-semibold leading-snug text-[#2D1F1D] sm:mt-6 sm:text-[26px]">
                {current.question}
              </h3>

              <div className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
                {current.options.map((option, idx) => {
                  const isPicked = selectedOption === idx;
                  const isAnswer = idx === current.correctIndex;
                  let style =
                    'border-[#EFE0DC] bg-[#FDF9F8] text-[#2D1F1D] hover:border-[#E5C994] hover:bg-[#FBF5EE]';
                  if (answered) {
                    if (isAnswer) {
                      style = 'border-[#C8984E] bg-[#FBF5EE] text-[#6E4D1F]';
                    } else if (isPicked) {
                      style = 'border-[#BE4B6C] bg-[#FDF0F3] text-[#A23A58]';
                    } else {
                      style = 'border-[#EFE0DC] bg-white text-[#8B7470] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={`${current.id}-${idx}`}
                      type="button"
                      onClick={() => handleSelect(idx)}
                      disabled={answered}
                      className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition disabled:cursor-default ${style}`}
                    >
                      <span>{option}</span>
                      {answered && isAnswer && <Check className="h-4 w-4 shrink-0 text-[#9D7132]" />}
                      {answered && isPicked && !isAnswer && <X className="h-4 w-4 shrink-0 text-[#BE4B6C]" />}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div className="animate-fade-up mt-6 rounded-xl border border-[#F0DCE0] bg-[#FBF5EE] p-4">
                  <p className="text-xs font-semibold text-[#C8984E]">
                    {isCorrect ? t.quiz.correctTitle : t.quiz.wrongTitle(senderName)}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#2D1F1D]">
                    {isCorrect ? current.rightFeedback : current.wrongFeedback}
                  </p>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#BE4B6C] px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_-8px_rgba(190,75,108,0.55)] transition hover:bg-[#A23A58]"
                    >
                      <span>{step + 1 >= questions.length ? t.quiz.seeResult : t.quiz.next}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-4 text-center">
              <p className="text-xs font-medium text-[#C8984E]">{t.quiz.resultEyebrow}</p>
              <p className="mt-3 font-serif text-5xl font-semibold text-[#2D1F1D] tabular-nums">
                {score} / {questions.length}
              </p>
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#66524F]">
                {closingMessage}
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href="#harapan"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#BE4B6C] px-6 py-2.5 text-sm font-medium text-white shadow-[0_8px_18px_-8px_rgba(190,75,108,0.55)] transition hover:bg-[#A23A58]"
                >
                  <span>{t.quiz.toCake}</span>
                  <ArrowDown className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#EFE0DC] bg-white px-5 py-2.5 text-sm font-medium text-[#66524F] transition hover:bg-[#FCEEEF]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{t.quiz.retry}</span>
                </button>
              </div>
            </div>
          )}
        </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
