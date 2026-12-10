/**
 * Content of the four phone mini-games and of the two screens before each of them, as drawn in
 * the FigCraft mockup (sheet `12  Муляж вмешивается · Раунды 1–4`, round 4 — page `11`).
 * Game copy is written with «е» instead of «ё».
 */
import type { RoundId } from "./types.js";

/** Mr. Mulyazh interferes once in rounds 1 and 3: the player has this long to react. */
export const REACTION_MS = 2600;

// ---- Before every round: «Что сделал Муляж», then «Ожидание старта» ------------------------------

export interface RoundBrief {
  /** «Муляж завалил команду созвонами» */
  title: string;
  skippy: string;
  /** Cut-out: /assets/rounds for rounds 1-3, the run of /assets/chase for round 4 */
  art: string;
  /** Tint of the illustration panel, of «К правилам» and of the countdown */
  tint: string;
  line: string;
  /** Ink of the band («Перед стартом»), of the numbered steps and of the countdown */
  ink: string;
  /** «Ожидание старта» */
  rulesTitle: string;
  rulesSub: string;
  steps: [string, string, string];
}

export const ROUNDS_BRIEF: Record<RoundId, RoundBrief> = {
  1: {
    title: "Муляж завалил команду созвонами",
    skippy: "Приглашения перекрыли задачу в Jira. Пока команда закрывает окна, Муляж готовит еще звонок.",
    art: "/assets/rounds/mulyazh-bell.webp",
    tint: "#DCEFFA",
    line: "#8AC3E9",
    ink: "#1E4C83",
    rulesTitle: "Завал созвонов",
    rulesSub: "Закрой задачу в Jira",
    steps: ["Закрой верхнее приглашение синим крестиком.", "Заглуши звонок Муляжа, пока он не позвал всех на встречу.", "В Jira выбери «Готово» и подтверди."]
  },
  2: {
    title: "Муляж сломал вход\u00a0в\u00a0систему",
    skippy: "Система больше не пускает команду. Пройди капчу, чтобы вернуть доступ к ФГИС ТП.",
    art: "/assets/rounds/mulyazh-sticker.webp",
    tint: "#D6EEDD",
    line: "#8FCF9F",
    ink: "#1F6B4A",
    rulesTitle: "Капча ФГИС ТП",
    rulesSub: "Выбери два предмета из шести",
    steps: ["По подсказке найди предметы, на которых держится прод ФГИС ТП.", "Если Муляж спрячет карточку, тапни по наклейке с усами.", "Нажми «Проверить два ответа»."]
  },
  3: {
    title: "Муляж отключил серверы",
    skippy: "Прод не запускается. Муляж перегнул кабели и вернулся с кусачками, чтобы сорвать подключение.",
    art: "/assets/rounds/mulyazh-cutters.webp",
    tint: "#DFE3F8",
    line: "#A9B4E8",
    ink: "#3B4A8C",
    rulesTitle: "Подключи серверы",
    rulesSub: "Верни прод в работу",
    steps: ["По схеме тапни по кабелю, затем по нужному порту.", "Муляж тянется к кабелю API. Защелкни порт A1, чтобы спасти его.", "Подай питание и запусти прод."]
  },
  4: {
    title: "Муляж уносит замечания",
    skippy: "Муляж схватил папку и бежит к лотку заказчиков. Если успеет добежать, замечания уйдут через систему.",
    art: "/assets/chase/mulyazh-run.webp",
    tint: "#D6EEDD",
    line: "#8FCF9F",
    ink: "#1F6B4A",
    rulesTitle: "Перехват замечаний",
    rulesSub: "Останови Муляжа до отправки",
    steps: ["Тапни по Муляжу, пока он не добежал до лотка.", "После каждого попадания Муляж бежит быстрее.", "Перехвати все три замечания."]
  }
};

// ---- Round 1: close the calls piled on top of the Jira task ----------------------------------

export type InviteTone = "blue" | "yellow" | "pink" | "purple" | "cream";

export interface Invite {
  id: string;
  title: string;
  sub: string;
  tone: InviteTone;
}

export const JIRA_TASK_KEY = "FGISTP-1762";
export const JIRA_TASK_TITLE = "Подтвердить, что невоспроизводимый дефект все еще не воспроизводится";

/** The two windows the round starts with; the last one lies on top. */
export const JIRA_INVITES: Invite[] = [
  { id: "sync", title: "Вечный синк", sub: "Повторяется: всегда", tone: "pink" },
  { id: "meeting", title: "Срочная встреча", sub: "Организатор: Муляж", tone: "cream" }
];

/** What drops on the task when Mr. Mulyazh's bell is missed: the task is free again once they are closed. */
export const JIRA_AMBUSH: Invite[] = [
  { id: "daily", title: "Срочный дейлик", sub: "Повестка: нужен ли дейлик", tone: "blue" },
  { id: "question", title: "Быстрый вопрос", sub: "Уложимся в два часа", tone: "yellow" }
];

export const JIRA_HINTS = {
  start: "Жми синий крестик на верхнем окне.",
  left1: "Закрой последнее приглашение.",
  bell: "Муляж зовет всех на встречу! Заглуши звонок.",
  muted: "Звонок заглушен! Тихо, закрывай задачу.",
  missed: "Муляж дозвонался! Еще два приглашения. Закрой верхнее.",
  menu: "Открой список статусов.",
  pick: "Переведи задачу в «Готово».",
  wrongStatus: "«На проверке» оставляет задачу открытой.",
  confirm: "Подтверди закрытие задачи."
};

// ---- Round 2: the 3×2 captcha -----------------------------------------------------------------

export interface CaptchaTile {
  id: string;
  label: string;
  /** Illustrated sticker of /assets/ui or /assets/rounds */
  src: string;
}

/** The riddle asks for two of these six; the mockup's order (top row first). */
export const CAPTCHA_TILES: CaptchaTile[] = [
  { id: "crutch", label: "Костыль", src: "/assets/ui/crutch.webp" },
  { id: "handbook", label: "Рук-во пользователя", src: "/assets/rounds/handbook.webp" },
  { id: "log", label: "ЖОЭ", src: "/assets/rounds/operations-log.webp" },
  { id: "clients", label: "Заказчики", src: "/assets/rounds/clients.webp" },
  { id: "plantain", label: "Подорожник", src: "/assets/ui/leaf.webp" },
  { id: "cat", label: "Кот в худи", src: "/assets/ui/cat.webp" }
];

/** The riddle points to the first pair. The two other pairs are an unadvertised easter egg. */
export const CAPTCHA_VALID_PAIRS = [
  ["crutch", "plantain"],
  ["crutch", "cat"],
  ["plantain", "cat"]
] as const;
/** The card Mr. Mulyazh covers with the mustache sticker once two cards are chosen. */
export const CAPTCHA_STICKER_CARD = "plantain";

export const CAPTCHA_CLUE = "Один помогает ходить, другой прикладывают к ссадине.";

export const CAPTCHA_HINTS = {
  start: "Выбери два предмета по подсказке над сеткой.",
  one: "Один предмет выбран. Найди второй по подсказке.",
  full: "Уже два предмета. Снять выбор — тап по выбранной карточке.",
  both: "Оба предмета выбраны. Жми «Проверить два ответа».",
  sticker: "Муляж спрятал карточку! Тапни по усам, чтобы снять наклейку.",
  ready: "Наклейка снята. Оба ответа на месте — проверяй!",
  wrong: "Не та пара. Прочти подсказку и выбери заново.",
  passed: "Проверка пройдена. Доступ восстановлен!"
};

// ---- Round 3: the patch panel ----------------------------------------------------------------
export interface Cable {
  id: string;
  label: string;
  color: string;
  port: string;
}

/** Four cables and the port each one must go to; two of the six ports are spare. */
export const PATCH_CABLES: Cable[] = [
  { id: "db", label: "БД", color: "#295EAC", port: "C2" },
  { id: "api", label: "API", color: "#A74945", port: "A1" },
  { id: "cache", label: "Кэш", color: "#2E7052", port: "K4" },
  { id: "ingress", label: "Вход", color: "#715095", port: "B3" }
];

export const PATCH_PORTS = ["A1", "Z9", "B3", "C2", "R7", "K4"];

/** Mr. Mulyazh comes with the cutters the moment this cable is plugged in. */
export const CUTTERS_CABLE = "api";
/** The port whose latch saves that cable (the yellow button sits in the slot of the spare port under it). */
export const CUTTERS_PORT = "A1";

export const PATCH_HINTS = {
  first: "Подключи «БД» к порту C2.",
  /** «Подключи «Кэш» к порту K4.» */
  next: (label: string, port: string) => `Подключи «${label}» к порту ${port}.`,
  took: (label: string) => `Найди порт для «${label}» по схеме.`,
  /** «Порт защищен! Подключи «Кэш» к порту K4.» */
  latched: (next: string) => `Порт защищен! ${next}`,
  cutters: "Муляж занес кусачки! Защелкни порт A1.",
  cut: "Муляж перекусил кабель API! Верни провод API в A1.",
  wrong: "Не тот порт. Сверь код по схеме.",
  all: "Все пары подключены. Подай питание.",
  power: "Питание есть. Запускай прод!",
  launched: "Серверы снова на связи!"
};

/** Three intercepted remarks win the round. */
export const CHASE_TARGET = 3;

/** Skippy line for each leg (0, 1, 2 remarks intercepted), for the last metres of a leg and for the two endings. */
export const CHASE_HINTS = {
  legs: ["Нажимай на бегущего Муляжа, чтобы он выронил замечание.", "Есть! Одно замечание у нас. Следи за следующим рывком.", "Муляж ускорился. Успей нажать еще раз!"],
  danger: "Он почти у лотка. Нажми на Муляжа!",
  all: "Все три замечания у команды. Заказчикам ничего не ушло.",
  delivered: "Муляж добежал до лотка. Замечания ушли заказчикам."
};
