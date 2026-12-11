import { useState, useEffect, useCallback } from 'react';
import { useRoute, Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getAuthToken } from '@/lib/auth-utils';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Trophy,
  AlertCircle,
  Sparkles,
  ListChecks,
  Target,
  Star,
  BookOpen,
  CalendarCheck,
  RotateCw,
} from 'lucide-react';
import StudentShell from '@/components/layout/StudentShell';
import { API_BASE_URL } from '@/lib/api-config';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { consecutiveDailyStreak } from '@/lib/quiz-play-stats';
import {
  QuizReviewHeader,
  QuizReviewQuestionCard,
  QuizReviewSidebar,
} from '@/components/quiz/QuizPlayChrome';

interface Question {
  _id: string;
  questionText: string;
  options: { text: string; isCorrect: boolean }[];
  correctAnswer: string;
  explanation?: string;
  difficulty: string;
  subject: {
    _id: string;
    name: string;
  } | string;
}

export default function IQRankBoostQuiz() {
  const [, params] = useRoute('/iq-rank-boost/quiz/:quizId');
  const backHref = '/iq-rank-boost-subjects';
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [results, setResults] = useState<{
    total: number;
    correct: number;
    incorrect: number;
    unattempted: number;
    score: number;
  } | null>(null);
  const [subjectName, setSubjectName] = useState('');
  const [quizTitle, setQuizTitle] = useState('Quiz');
  const [quizId, setQuizId] = useState('');
  const [hasStarted, setHasStarted] = useState(false);
  const [navDirection, setNavDirection] = useState(1);
  const [isDailyQuiz, setIsDailyQuiz] = useState(false);
  const [lockedUntilTomorrow, setLockedUntilTomorrow] = useState(false);
  const [playStreak, setPlayStreak] = useState(0);
  const [nextUnlockLabel, setNextUnlockLabel] = useState('tomorrow at midnight (IST)');

  useEffect(() => {
    if (params?.quizId) {
      setQuizId(params.quizId);
      setHasStarted(false);
      setIsSubmitted(false);
      setResults(null);
      setAnswers({});
      setCurrentQuestionIndex(0);
      void fetchQuestions(params.quizId);
    }
  }, [params?.quizId]);

  const fetchQuestions = async (id: string) => {
    try {
      setIsLoading(true);
      const token = getAuthToken();
      const questionsResponse = await fetch(
        `${API_BASE_URL}/api/student/iq-rank-questions?quizId=${encodeURIComponent(id)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        },
      );

      if (!questionsResponse.ok) {
        toast({
          title: 'Could not load quiz',
          description: 'This quiz may not be available for your class or trial account.',
          variant: 'destructive',
        });
        setQuestions([]);
        return;
      }

      const questionsData = await questionsResponse.json();
      const fetchedQuestions = questionsData.data || questionsData.questions || [];
      const quiz = questionsData.quiz;
      const dailyMeta = questionsData.daily;
      const dailyBank =
        quiz?.questionBankSource === 'daily-quiz-xlsx' ||
        quiz?.activityType === 'daily' ||
        Boolean(dailyMeta);
      setIsDailyQuiz(dailyBank);

      try {
        const statusRes = await fetch(`${API_BASE_URL}/api/student/daily-quiz-status`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        if (statusRes.ok) {
          const statusJson = await statusRes.json();
          setPlayStreak(consecutiveDailyStreak(statusJson?.data));
          if (statusJson?.data?.nextUnlockDateKey) {
            setNextUnlockLabel(statusJson.data.nextUnlockDateKey);
          }
        }
      } catch {
        /* streak is optional chrome */
      }
      const shuffled = dailyBank
        ? fetchedQuestions
        : [...fetchedQuestions].sort(() => Math.random() - 0.5);
      setQuestions(shuffled);

      if (quiz) {
        setQuizTitle(quiz.title || 'Quiz');
        if (quiz.subject && typeof quiz.subject === 'object' && quiz.subject.name) {
          setSubjectName(quiz.subject.name);
        }
      } else if (shuffled.length > 0) {
        const firstQuestion = shuffled[0];
        if (typeof firstQuestion.subject === 'object' && firstQuestion.subject?.name) {
          setSubjectName(firstQuestion.subject.name);
        }
        setQuizTitle('Quiz');
      }

      if (dailyBank && dailyMeta?.completed) {
        const total = Number(dailyMeta.pickCount) || shuffled.length || 5;
        const score =
          dailyMeta.score != null
            ? Number(dailyMeta.score)
            : null;
        // Prefer live status endpoint for exact score if questions response omits it
        try {
          const statusRes = await fetch(`${API_BASE_URL}/api/student/daily-quiz-status`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include',
          });
          if (statusRes.ok) {
            const statusJson = await statusRes.json();
            const today = statusJson?.data?.today;
            setPlayStreak(consecutiveDailyStreak(statusJson?.data));
            if (statusJson?.data?.nextUnlockDateKey) {
              setNextUnlockLabel(statusJson.data.nextUnlockDateKey);
            }
            if (today?.completed) {
              const t = Number(today.totalQuestions) || total;
              const c = Number(today.correctCount) || 0;
              setResults({
                total: t,
                correct: c,
                incorrect: Math.max(0, t - c),
                unattempted: 0,
                score: today.score != null ? Number(today.score) : score ?? 0,
              });
              setIsSubmitted(true);
              setLockedUntilTomorrow(true);
              setHasStarted(true);
              return;
            }
          }
        } catch {
          /* fall through */
        }
        if (score != null) {
          setResults({
            total,
            correct: 0,
            incorrect: 0,
            unattempted: 0,
            score,
          });
          setIsSubmitted(true);
          setLockedUntilTomorrow(true);
          setHasStarted(true);
        }
      }
    } catch (error) {
      console.error('Error fetching questions:', error);
      toast({
        title: 'Error',
        description: 'Something went wrong while loading the quiz.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSelect = (questionId: string, selectedOption: string) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: selectedOption }));
  };

  const jumpToQuestion = useCallback(
    (index: number) => {
      setNavDirection(index > currentQuestionIndex ? 1 : -1);
      setCurrentQuestionIndex(index);
    },
    [currentQuestionIndex],
  );

  const handleSubmit = async () => {
    if (questions.length === 0 || isSubmitted) return;

    let correct = 0;
    let incorrect = 0;
    let unattempted = 0;

    questions.forEach((question) => {
      const userAnswer = answers[question._id];
      if (!userAnswer) unattempted += 1;
      else if (userAnswer === question.correctAnswer) correct += 1;
      else incorrect += 1;
    });

    const score = Math.round((correct / questions.length) * 100);
    setResults({ total: questions.length, correct, incorrect, unattempted, score });
    setIsSubmitted(true);

    try {
      const token = getAuthToken();
      const subjectId =
        questions.length > 0 && questions[0].subject
          ? typeof questions[0].subject === 'object'
            ? questions[0].subject._id
            : questions[0].subject
          : null;

      const res = await fetch(`${API_BASE_URL}/api/student/iq-rank-quiz-result`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          quizId: quizId || params?.quizId,
          subjectId,
          subject: subjectId,
          totalQuestions: questions.length,
          correctAnswers: correct,
          incorrectAnswers: incorrect,
          unattempted,
          score,
          answers,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 409 || data?.code === 'DAILY_QUIZ_ALREADY_COMPLETED') {
        setLockedUntilTomorrow(true);
        toast({
          title: 'Already completed today',
          description: data?.message || 'Come back tomorrow for a new daily quiz.',
        });
        return;
      }
      if (!res.ok || !data?.success) {
        toast({
          title: 'Could not save result',
          description: data?.message || 'Your score is shown, but saving failed. Try again later.',
          variant: 'destructive',
        });
        return;
      }
      if (data?.daily?.lockedUntilTomorrow || isDailyQuiz) {
        setLockedUntilTomorrow(true);
        setPlayStreak((s) => Math.max(1, s + 1));
      }
      toast({
        title: 'Result saved',
        description: isDailyQuiz
          ? 'Today’s quiz is done. A new set unlocks tomorrow.'
          : 'Your score has been recorded.',
      });
    } catch (error) {
      console.error('Error saving quiz result:', error);
      toast({
        title: 'Could not save result',
        description: 'Check your connection and try submitting again.',
        variant: 'destructive',
      });
    }
  };

  const currentQuestion = questions[currentQuestionIndex];
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);
  const canGoPrev = currentQuestionIndex > 0;
  const canGoNext = currentQuestionIndex < questions.length - 1;

  const goPrev = useCallback(() => {
    setNavDirection(-1);
    setCurrentQuestionIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setNavDirection(1);
    setCurrentQuestionIndex((i) => Math.min(questions.length - 1, i + 1));
  }, [questions.length]);

  useEffect(() => {
    if (!hasStarted || isSubmitted || isLoading || questions.length === 0) return;
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (canGoNext) goNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasStarted, isSubmitted, isLoading, questions.length, canGoNext, goPrev, goNext]);

  if (isLoading) {
    return (
      <StudentShell>
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
          <Skeleton className="h-28 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      </StudentShell>
    );
  }

  if (questions.length === 0) {
    return (
      <StudentShell>
        <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <AlertCircle className="h-8 w-8 text-slate-400" />
          </div>
          <h2 className="mb-2 text-xl font-bold text-ink">No questions yet</h2>
          <p className="mb-6 text-sm text-slate-600">
            This quiz has no questions for your class, or it is not assigned to you.
          </p>
          <Link href={backHref}>
            <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to quizzes
            </Button>
          </Link>
        </div>
      </StudentShell>
    );
  }

  if (!hasStarted && !isSubmitted) {
    const startTips = [
      {
        text: 'Pick an answer for each question — you can jump around anytime',
        icon: Target,
        tile: 'bg-gradient-to-br from-indigo-500 to-violet-600',
      },
      {
        text: 'Submit to see score, explanations, and your streak',
        icon: Trophy,
        tile: 'bg-gradient-to-br from-pink-500 to-rose-500',
      },
      {
        text: isDailyQuiz
          ? 'Come back tomorrow for a fresh daily set — don’t break the streak'
          : 'Retake later from Quiz if you want a better score',
        icon: RotateCw,
        tile: 'bg-gradient-to-br from-amber-400 to-orange-500',
      },
    ];

    return (
      <StudentShell>
        <div className="mx-auto max-w-2xl px-4 py-6 pb-20">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_24px_60px_-30px_rgba(79,70,229,0.55)]"
          >
            {/* Purple hero */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#5b4be8] via-[#6d4ae8] to-[#8b5cf6] px-5 pb-6 pt-6 sm:px-7 sm:pt-7">
              

              <motion.div
                initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 18 }}
                className="relative mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 py-1.5 pl-1.5 pr-4 ring-1 ring-white/25"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-white">
                  <Star className="h-3.5 w-3.5 fill-current" />
                </span>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white">
                  Ready to start
                </span>
              </motion.div>

              <h1 className="relative text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                {quizTitle}
              </h1>
              {subjectName ? (
                <p className="relative mt-1.5 text-sm font-medium text-white/75">{subjectName}</p>
              ) : null}

              {/* Stat chips */}
              <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: ListChecks,
                    label: 'Questions',
                    value: questions.length,
                    card: 'bg-white/95',
                    tile: 'bg-gradient-to-br from-violet-500 to-purple-600',
                  },
                  {
                    icon: BookOpen,
                    label: 'Subject',
                    value: subjectName || 'General',
                    card: 'bg-sky-50/95',
                    tile: 'bg-gradient-to-br from-sky-500 to-blue-600',
                  },
                  {
                    icon: CalendarCheck,
                    label: 'Mode',
                    value: isDailyQuiz ? 'Daily' : 'Practice',
                    card: 'bg-emerald-50/95',
                    tile: 'bg-gradient-to-br from-emerald-500 to-teal-600',
                  },
                ].map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18 + index * 0.08, duration: 0.35 }}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl px-3.5 py-3 shadow-lg shadow-indigo-900/10',
                      stat.card,
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-md',
                        stat.tile,
                      )}
                    >
                      <stat.icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-extrabold leading-tight text-slate-900">
                        {stat.value}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {stat.label}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* White body */}
            <div className="space-y-2.5 px-5 py-6 sm:px-7">
              {startTips.map((tip, index) => (
                <motion.div
                  key={tip.text}
                  initial={reduceMotion ? false : { opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + index * 0.09, duration: 0.35 }}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-3.5 py-3 shadow-sm"
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm',
                      tip.tile,
                    )}
                  >
                    <tip.icon className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-medium text-slate-700">{tip.text}</span>
                </motion.div>
              ))}

              <div className="flex flex-col gap-3 pt-3 sm:flex-row">
                <Link href={backHref} className="sm:flex-1">
                  <Button
                    variant="ghost"
                    className="h-12 w-full rounded-full bg-violet-50 font-bold text-violet-700 hover:bg-violet-100"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                  </Button>
                </Link>
                <motion.div
                  className="sm:flex-[1.5]"
                  whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                >
                  <Button
                    className="quiz-start-btn h-12 w-full rounded-full bg-gradient-to-r from-[#7c3aed] via-[#6366f1] to-[#3b82f6] pl-6 pr-2 text-base font-bold text-white shadow-lg shadow-indigo-300/50 hover:opacity-95"
                    onClick={() => setHasStarted(true)}
                  >
                    <span className="flex-1 text-center">Let&apos;s Start</span>
                    <span className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25">
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  </Button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </div>
      </StudentShell>
    );
  }

  if (isSubmitted && results) {
    return (
      <StudentShell>
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-20">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_24px_60px_-30px_rgba(79,70,229,0.55)]"
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-[#5b4be8] via-[#6d4ae8] to-[#8b5cf6] px-5 pb-6 pt-6 text-white sm:px-7 sm:pt-7">
              

              <div className="relative mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 py-1.5 pl-1.5 pr-4 ring-1 ring-white/25">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-white">
                      <Star className="h-3.5 w-3.5 fill-current" />
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.14em]">
                      Quiz complete
                    </span>
                  </div>
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{quizTitle}</h1>
                  {subjectName ? (
                    <p className="mt-1 text-sm font-medium text-white/75">{subjectName}</p>
                  ) : null}
                </div>
                <motion.span
                  animate={reduceMotion ? undefined : { rotate: [0, -8, 8, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-lg"
                >
                  <Trophy className="h-7 w-7" />
                </motion.span>
              </div>

              <div className="relative mb-5 flex items-end gap-2">
                <motion.span
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 16 }}
                  className="text-5xl font-black tabular-nums sm:text-6xl"
                >
                  {results.score}%
                </motion.span>
                <span className="mb-2 text-sm font-medium text-white/75">score</span>
              </div>

              <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {
                    label: 'Total',
                    value: results.total,
                    card: 'bg-white/95',
                    tile: 'bg-gradient-to-br from-violet-500 to-purple-600',
                  },
                  {
                    label: 'Correct',
                    value: results.correct,
                    card: 'bg-emerald-50/95',
                    tile: 'bg-gradient-to-br from-emerald-500 to-teal-600',
                  },
                  {
                    label: 'Wrong',
                    value: results.incorrect,
                    card: 'bg-rose-50/95',
                    tile: 'bg-gradient-to-br from-rose-500 to-pink-600',
                  },
                  {
                    label: 'Skipped',
                    value: results.unattempted,
                    card: 'bg-sky-50/95',
                    tile: 'bg-gradient-to-br from-sky-500 to-blue-600',
                  },
                ].map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + index * 0.07, duration: 0.35 }}
                    className={cn(
                      'rounded-2xl px-3.5 py-3 shadow-lg shadow-indigo-900/10',
                      stat.card,
                    )}
                  >
                    <span
                      className={cn(
                        'mb-1.5 flex h-2 w-8 rounded-full',
                        stat.tile,
                      )}
                    />
                    <div className="text-xl font-extrabold tabular-nums text-slate-900">
                      {stat.value}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      {stat.label}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-7">
              <Link href={backHref}>
                <Button className="quiz-start-btn h-12 rounded-full bg-gradient-to-r from-[#7c3aed] via-[#6366f1] to-[#3b82f6] px-6 font-bold text-white shadow-lg shadow-indigo-300/50 hover:opacity-95">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to quizzes
                </Button>
              </Link>
              {lockedUntilTomorrow || isDailyQuiz ? (
                <p className="text-sm font-medium text-slate-600">
                  Streak saved. Next daily quiz unlocks tomorrow — come back and keep it going.
                </p>
              ) : null}
            </div>
          </motion.div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_16.5rem]">
            <div>
              <QuizReviewHeader />
              <div className="space-y-3">
                {questions.map((question, index) => {
                  const userAnswer = answers[question._id];
                  const isCorrect = userAnswer === question.correctAnswer;
                  const isAnswered = Boolean(userAnswer);
                  return (
                    <QuizReviewQuestionCard
                      key={question._id}
                      index={index}
                      questionText={question.questionText}
                      options={question.options}
                      userAnswer={userAnswer}
                      isCorrect={isCorrect}
                      isAnswered={isAnswered}
                      explanation={question.explanation}
                    />
                  );
                })}
              </div>
            </div>
            <QuizReviewSidebar
              streak={Math.max(playStreak, lockedUntilTomorrow || isDailyQuiz ? 1 : 0)}
              locked={lockedUntilTomorrow || isDailyQuiz}
              nextUnlockLabel={nextUnlockLabel}
            />
          </div>
        </div>
      </StudentShell>
    );
  }

  return (
    <StudentShell>
      <div className="quiz-play-stage relative mx-auto max-w-4xl px-4 py-5 pb-24">
        

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#5b4be8] via-[#6d4ae8] to-[#8b5cf6] p-5 text-white shadow-[0_20px_40px_-24px_rgba(79,70,229,0.65)] sm:p-6"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <motion.div
                className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1 pr-3 ring-1 ring-white/25"
                animate={reduceMotion ? undefined : { opacity: [0.85, 1, 0.85] }}
                transition={{ duration: 2.2, repeat: Infinity }}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-white">
                  <Sparkles className="h-3 w-3" />
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em]">
                  In progress
                </span>
              </motion.div>
              <h1 className="truncate text-xl font-bold sm:text-2xl">{quizTitle}</h1>
              {subjectName ? <p className="mt-1 text-sm text-white/80">{subjectName}</p> : null}
            </div>
            <Link href={backHref}>
              <Button variant="ghost" size="sm" className="shrink-0 rounded-xl text-white hover:bg-white/15">
                <ArrowLeft className="mr-1 h-4 w-4" />
                Exit
              </Button>
            </Link>
          </div>

          <div className="mb-2 flex items-center justify-between text-xs font-medium text-white/80 sm:text-sm">
            <span>
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
            <span>
              {answeredCount} answered
              {unansweredCount > 0 ? ` · ${unansweredCount} left` : ''}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-white/20">
            <motion.div
              className="h-full rounded-full bg-[#c6f34a]"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 18 }}
            />
          </div>
        </motion.div>

        <AnimatePresence mode="wait" custom={navDirection}>
          <motion.article
            key={currentQuestion._id || currentQuestionIndex}
            custom={navDirection}
            initial={
              reduceMotion
                ? false
                : { opacity: 0, x: navDirection > 0 ? 72 : -72, rotateY: navDirection > 0 ? 4 : -4 }
            }
            animate={{ opacity: 1, x: 0, rotateY: 0 }}
            exit={
              reduceMotion
                ? undefined
                : { opacity: 0, x: navDirection > 0 ? -56 : 56, scale: 0.96 }
            }
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="relative overflow-hidden rounded-[1.75rem] border border-indigo-100 bg-white shadow-[0_20px_50px_-28px_rgba(79,70,229,0.5)]"
          >
            

            <div className="relative p-5 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <motion.span
                  key={`q-${currentQuestionIndex}`}
                  initial={reduceMotion ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 16 }}
                  className="rounded-full bg-indigo-600 px-3.5 py-1 text-xs font-bold text-white shadow-md shadow-indigo-300/50"
                >
                  Q{currentQuestionIndex + 1}
                </motion.span>
                <Badge variant="outline" className="capitalize border-violet-200 bg-violet-50 text-violet-700">
                  {currentQuestion.difficulty || 'mixed'}
                </Badge>
              </div>
              <motion.p
                key={`text-${currentQuestionIndex}`}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06, duration: 0.28 }}
                className="mb-6 text-lg font-bold leading-relaxed text-slate-900 sm:text-xl"
              >
                {currentQuestion.questionText}
              </motion.p>

              <div className="grid gap-3">
                {currentQuestion.options.map((option, optIndex) => {
                  const letter = String.fromCharCode(65 + optIndex);
                  const selected = answers[currentQuestion._id] === option.text;
                  return (
                    <motion.button
                      key={`${currentQuestion._id}-${optIndex}`}
                      type="button"
                      initial={reduceMotion ? false : { opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + optIndex * 0.07, type: 'spring', stiffness: 320, damping: 24 }}
                      onClick={() => handleAnswerSelect(currentQuestion._id, option.text)}
                      whileHover={reduceMotion ? undefined : { scale: 1.02, x: 6 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                      className={cn(
                        'quiz-option-btn quiz-option-pop flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-4 text-left',
                        selected
                          ? 'border-indigo-500 bg-gradient-to-r from-indigo-50 via-violet-50 to-indigo-50 shadow-lg shadow-indigo-100/80 ring-2 ring-indigo-200/60'
                          : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300 hover:bg-white hover:shadow-md',
                      )}
                    >
                      <motion.span
                        layout
                        animate={selected && !reduceMotion ? { scale: [1, 1.15, 1] } : {}}
                        transition={{ duration: 0.35 }}
                        className={cn(
                          'mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black',
                          selected
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-300/40'
                            : 'bg-white text-indigo-600 ring-1 ring-indigo-100',
                        )}
                      >
                        {letter}
                      </motion.span>
                      <span className="pt-1.5 text-sm font-semibold text-slate-800 sm:text-base">
                        {option.text}
                      </span>
                      <AnimatePresence mode="wait">
                        {selected ? (
                          <motion.span
                            key="check"
                            initial={reduceMotion ? false : { scale: 0, rotate: -90 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            className="ml-auto mt-1.5"
                          >
                            <CheckCircle2 className="h-6 w-6 shrink-0 text-indigo-600" />
                          </motion.span>
                        ) : (
                          <motion.span key="empty" className="ml-auto mt-1.5">
                            <Circle className="h-6 w-6 shrink-0 text-slate-200" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-7 flex flex-col gap-4 border-t border-indigo-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <motion.div whileTap={reduceMotion ? undefined : { scale: 0.96 }}>
                  <Button
                    variant="outline"
                    className="h-12 w-full rounded-full border-indigo-200 bg-white px-6 text-indigo-700 hover:bg-indigo-50 sm:w-auto"
                    onClick={goPrev}
                    disabled={!canGoPrev}
                  >
                    <ArrowLeft className="mr-2 h-5 w-5" />
                    Previous
                  </Button>
                </motion.div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 px-1">
                  {questions.map((question, index) => {
                    const isAnswered = Boolean(answers[question._id]);
                    const isCurrent = index === currentQuestionIndex;
                    return (
                      <motion.button
                        key={question._id}
                        type="button"
                        layout
                        whileHover={reduceMotion ? undefined : { scale: 1.15 }}
                        whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                        onClick={() => jumpToQuestion(index)}
                        className={cn(
                          'h-2.5 rounded-full transition-all',
                          isCurrent
                            ? 'w-8 bg-indigo-600'
                            : isAnswered
                              ? 'w-2.5 bg-emerald-400'
                              : 'w-2.5 bg-slate-200 hover:bg-indigo-300',
                        )}
                        aria-label={`Go to question ${index + 1}`}
                      />
                    );
                  })}
                </div>

                <motion.div whileTap={reduceMotion ? undefined : { scale: 0.96 }}>
                  {canGoNext ? (
                    <Button
                      className="quiz-start-btn h-12 w-full rounded-full bg-indigo-600 px-6 text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 sm:w-auto"
                      onClick={goNext}
                    >
                      Next
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  ) : (
                    <Button
                      className="quiz-start-btn h-12 w-full rounded-full bg-violet-600 px-6 text-white shadow-md shadow-violet-200 hover:bg-violet-700 sm:w-auto"
                      onClick={() => void handleSubmit()}
                    >
                      Submit quiz
                    </Button>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
    </StudentShell>
  );
}
