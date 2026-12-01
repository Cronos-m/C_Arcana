import { TAROT_CARDS, SUIT_META } from "../data/cards.js";
import { LESSONS } from "../data/lessons.js";

function shuffle(arr) {
  return arr
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map((pair) => pair[1]);
}

function findLessonIdForCard(cardId) {
  const lesson = LESSONS.find((l) => l.cardIds.includes(cardId));
  return lesson ? lesson.id : null;
}

function buildStandardQuestion(card, mode) {
  const lessonId = findLessonIdForCard(card.id);
  const sameKindPool = TAROT_CARDS.filter(
    (c) => c.id !== card.id && c.arcana === card.arcana && c.suit === card.suit
  );
  const fallbackPool = TAROT_CARDS.filter((c) => c.id !== card.id);
  const distractors = shuffle(sameKindPool.length >= 3 ? sameKindPool : fallbackPool).slice(0, 3);

  if (mode === "upright") {
    const options = shuffle([card, ...distractors]).map((c) => ({
      id: c.id,
      text: c.uprightEs
    }));
    return {
      cardId: card.id,
      lessonId,
      isTrap: false,
      showCardImage: true,
      reversedImage: false,
      promptEs: `¿Cuál es el significado principal al derecho de ${card.nameEs}?`,
      subPromptEs: "",
      options,
      correctOptionId: card.id,
      explanationEs: `${card.nameEs} al derecho representa: ${card.uprightEs}. ${card.summaryEs}`
    };
  }

  if (mode === "reversed") {
    const options = shuffle([card, ...distractors]).map((c) => ({
      id: c.id,
      text: c.reversedEs
    }));
    return {
      cardId: card.id,
      lessonId,
      isTrap: false,
      showCardImage: true,
      reversedImage: true,
      promptEs: `${card.nameEs} aparece invertida. ¿Qué señala habitualmente?`,
      subPromptEs: "",
      options,
      correctOptionId: card.id,
      explanationEs: `${card.nameEs} invertida indica: ${card.reversedEs}. Mientras que al derecho significa: ${card.uprightEs}.`
    };
  }

  const options = shuffle([card, ...distractors]).map((c) => ({
    id: c.id,
    text: c.nameEs
  }));
  return {
    cardId: card.id,
    lessonId,
    isTrap: false,
    showCardImage: false,
    reversedImage: false,
    promptEs: "¿A qué carta corresponde esta descripción al derecho?",
    subPromptEs: `«${card.uprightEs}»`,
    options,
    correctOptionId: card.id,
    explanationEs: `Esa descripción pertenece a ${card.nameEs}. ${card.summaryEs}`
  };
}

function buildTrapQuestion(card) {
  const lessonId = findLessonIdForCard(card.id);

  // Pregunta trampa tipo A: El enunciado cita el significado INVERTIDO como si fuera al derecho para detectar atención
  if (Math.random() < 0.55) {
    const otherCards = shuffle(TAROT_CARDS.filter((c) => c.id !== card.id)).slice(0, 2);
    const options = shuffle([
      {
        id: "trap-true",
        text: `Sí, ese es exactamente el significado al derecho de ${card.nameEs}.`
      },
      {
        id: "trap-reversed",
        text: `No: ese significado corresponde a ${card.nameEs} INVERTIDA, no al derecho.`
      },
      {
        id: "trap-other-1",
        text: `No: ese significado al derecho pertenece a ${otherCards[0].nameEs}.`
      },
      {
        id: "trap-other-2",
        text: `No: ese significado al derecho pertenece a ${otherCards[1].nameEs}.`
      }
    ]);

    return {
      cardId: card.id,
      lessonId,
      isTrap: true,
      showCardImage: true,
      reversedImage: false,
      promptEs: `Pregunta de atención: Se afirma que «${card.reversedEs}» es el significado AL DERECHO de ${card.nameEs}. ¿Es correcto?`,
      subPromptEs: "",
      options,
      correctOptionId: "trap-reversed",
      explanationEs: `¡Buen ojo! «${card.reversedEs}» es el significado de ${card.nameEs} INVERTIDA. Al derecho significa: ${card.uprightEs}.`
    };
  }

  // Pregunta trampa tipo B: Palo / Elemento si es arcano menor, o diferenciación Mayor vs Menor
  if (card.arcana === "minor" && card.suit && SUIT_META[card.suit]) {
    const suitInfo = SUIT_META[card.suit];
    const allSuits = Object.values(SUIT_META);
    const options = shuffle(
      allSuits.map((s) => ({
        id: s.id,
        text: `${s.nameEs} · Elemento ${s.elementEs} (${s.themeEs.split(",")[0]})`
      }))
    );

    return {
      cardId: card.id,
      lessonId,
      isTrap: true,
      showCardImage: false,
      reversedImage: false,
      promptEs: `Pregunta de atención: ${card.nameEs} aborda «${card.uprightEs}». ¿A qué palo y elemento pertenece esta energía?`,
      subPromptEs: "",
      options,
      correctOptionId: suitInfo.id,
      explanationEs: `${card.nameEs} pertenece al palo de ${suitInfo.nameEs}, asociado al elemento ${suitInfo.elementEs} (${suitInfo.themeEs}).`
    };
  }

  return buildStandardQuestion(card, "reversed");
}

export function generateLessonQuiz(lesson) {
  const cards = lesson.cardIds
    .map((id) => TAROT_CARDS.find((c) => c.id === id))
    .filter(Boolean);

  const questions = [];
  cards.forEach((card, idx) => {
    const mode = idx % 3 === 0 ? "upright" : idx % 3 === 1 ? "identify" : "reversed";
    questions.push(buildStandardQuestion(card, mode));
  });

  if (cards.length > 0) {
    questions.push(buildTrapQuestion(cards[Math.floor(Math.random() * cards.length)]));
  }

  return shuffle(questions).slice(0, Math.min(8, Math.max(5, questions.length)));
}

export function generateCumulativeExam(exam) {
  const scopeLessons = LESSONS.filter((l) => exam.scopeSectionIds.includes(l.sectionId));
  const poolIds = Array.from(new Set(scopeLessons.flatMap((l) => l.cardIds)));
  const poolCards = shuffle(
    poolIds.map((id) => TAROT_CARDS.find((c) => c.id === id)).filter(Boolean)
  );

  const count = exam.questionCount || 10;
  const selectedCards = poolCards.slice(0, count);
  const trapEvery = 3;

  return selectedCards.map((card, idx) => {
    if ((idx + 1) % trapEvery === 0) {
      return buildTrapQuestion(card);
    }
    const mode = idx % 3 === 0 ? "upright" : idx % 3 === 1 ? "reversed" : "identify";
    return buildStandardQuestion(card, mode);
  });
}