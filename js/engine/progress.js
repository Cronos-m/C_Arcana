import { TAROT_CARDS } from "../data/cards.js";
import { SECTIONS, LESSONS } from "../data/lessons.js";

export function getTodayKey(date = new Date()) {
  return date.toDateString();
}

export function getYesterdayKey(date = new Date()) {
  return new Date(date.getTime() - 86400000).toDateString();
}

export function getActiveStreak(progress) {
  const today = getTodayKey();
  const yest = getYesterdayKey();
  if (progress.lastActiveDate === today || progress.lastActiveDate === yest) {
    return progress.streak || 0;
  }
  return 0;
}

export function recordDailyActivity(progress) {
  const today = getTodayKey();
  const yest = getYesterdayKey();

  if (progress.lastActiveDate !== today) {
    progress.streak = progress.lastActiveDate === yest ? (progress.streak || 0) + 1 : 1;
    progress.lastActiveDate = today;
    progress.bestStreak = Math.max(progress.bestStreak || 0, progress.streak);
  }

  const days = new Set(progress.activeDays || []);
  days.add(today);
  progress.activeDays = Array.from(days).slice(-90);
}

export function getGroupMastery(learnedCardIds) {
  const learnedSet = new Set(learnedCardIds || []);
  const groups = [
    { id: "major", labelEs: "Arcanos Mayores", total: 22, learned: 0 },
    { id: "wands", labelEs: "Bastos", total: 14, learned: 0 },
    { id: "cups", labelEs: "Copas", total: 14, learned: 0 },
    { id: "swords", labelEs: "Espadas", total: 14, learned: 0 },
    { id: "pentacles", labelEs: "Oros", total: 14, learned: 0 }
  ];

  TAROT_CARDS.forEach((card) => {
    if (!learnedSet.has(card.id)) return;
    const key = card.arcana === "major" ? "major" : card.suit;
    const target = groups.find((g) => g.id === key);
    if (target) target.learned += 1;
  });

  return groups.map((g) => ({
    ...g,
    percent: Math.round((g.learned / g.total) * 100)
  }));
}

export function getEarnedBadges(progress) {
  const completed = progress.completedLessons || {};
  return SECTIONS.map((sec) => {
    const sectionLessons = LESSONS.filter((l) => l.sectionId === sec.id);
    const allLessonsDone = sectionLessons.every((l) => Boolean(completed[l.id]));
    const examPassed = Boolean(completed[sec.examId]);
    return {
      sectionId: sec.id,
      titleEs: sec.badgeEs,
      color: sec.color,
      earned: allLessonsDone && examPassed
    };
  });
}

export function getOrientativeRank(progress) {
  const learnedCount = (progress.learnedCards || []).length;
  const completedExams = SECTIONS.filter((s) => Boolean(progress.completedLessons?.[s.examId])).length;

  if (learnedCount >= 70 && completedExams >= 4) {
    return {
      id: "connoisseur",
      labelEs: "Conocedor"
    };
  }
  if (learnedCount >= 42 && completedExams >= 2) {
    return {
      id: "advanced",
      labelEs: "Estudiante avanzado"
    };
  }
  if (learnedCount >= 16 || completedExams >= 1) {
    return {
      id: "apprentice",
      labelEs: "Aprendiz"
    };
  }
  return {
    id: "beginner",
    labelEs: "Principiante"
  };
}