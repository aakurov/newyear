/**
 * Content of the four phone mini-games, as drawn in the FigCraft mockup
 * (pages `03 Атака приглашений` … `06 Перехват замечаний`).
 */

// ---- Round 1: close the calls piled on top of the Jira task ----------------------------------
export type InviteTone = "blue" | "yellow" | "pink" | "purple" | "cream";

export interface Invite {
  id: string;
  title: string;
  sub: string;
  tone: InviteTone;
}

export const JIRA_TASK = "Загрузить подписанные акты";

/** The four windows the round starts with; the last one lies on top. */
export const JIRA_INVITES: Invite[] = [
  { id: "daily", title: "Срочный дейлик", sub: "Повестка: нужен ли дейлик", tone: "blue" },
  { id: "question", title: "Быстрый вопрос", sub: "Уложимся в два часа", tone: "yellow" },
  { id: "sync", title: "Вечный синк", sub: "Повторяется: всегда", tone: "pink" },
  { id: "check", title: "Проверка календаря", sub: "Организатор: Муляж", tone: "purple" }
];

/** Spam that can drop on top of the stack while the player is clearing it. */
export const JIRA_SPAM: (Invite & { hint: string })[] = [
  { id: "moved", title: "Синк перенесли", sub: "Перенос с 18:59 на 19:00", tone: "pink", hint: "Муляж перенес синк. Он снова сверху." },
  { id: "urgent", title: "Срочно после синка", sub: "Подключиться все-таки нужно", tone: "yellow", hint: "Новое окно снова перекрыло задачу." },
  { id: "meta", title: "Дейлик про дейлик", sub: "В повестке еще один дейлик", tone: "blue", hint: "Еще один дейлик. Закрывай верхнее окно." },
  { id: "last", title: "Последний созвон", sub: "Последний. Наверное.", tone: "cream", hint: "Поймай последнее новое приглашение." }
];

/** How many spam windows one round drops on the stack. */
export const JIRA_SPAM_COUNT = 2;

export const JIRA_HINTS = {
  start: "Синий крестик закрывает верхнее окно.",
  left3: "Новых приглашений больше нет.",
  left2: "Задача уже видна. Осталось два окна.",
  left1: "Закрой последнее приглашение.",
  menu: "Открой список статусов.",
  pick: "Переведи задачу в «Готово».",
  wrongStatus: "«На проверке» оставляет задачу открытой.",
  confirm: "Подтверди закрытие задачи."
};

// ---- Round 2: the 3×4 captcha -----------------------------------------------------------------
export type CaptchaIcon = "crutch" | "dumpling" | "mug" | "monitor" | "leaf" | "cat" | "stamp" | "printer" | "file" | "patch" | "testprod" | "emptyact";

export interface CaptchaTile {
  id: string;
  label: string;
  icon: CaptchaIcon;
}

export const CAPTCHA_TILES: CaptchaTile[] = [
  { id: "crutch", label: "Костыль", icon: "crutch" },
  { id: "pelmeni", label: "Пельмень", icon: "dumpling" },
  { id: "cup", label: "Чашка Макса", icon: "mug" },
  { id: "bsod", label: "Синий экран", icon: "monitor" },
  { id: "plantain", label: "Подорожник", icon: "leaf" },
  { id: "cat", label: "Кот в худи", icon: "cat" },
  { id: "stamp", label: "Красная печать", icon: "stamp" },
  { id: "printer", label: "Принтер", icon: "printer" },
  { id: "docx", label: "финал_2.docx", icon: "file" },
  { id: "patch", label: "Патч", icon: "patch" },
  { id: "testprod", label: "Тестовый прод", icon: "testprod" },
  { id: "emptyact", label: "Пустой акт", icon: "emptyact" }
];

/** Seven riddles: three clues each, and the three tiles that answer them. `order` shuffles the grid. */
export const CAPTCHA_SETS: { riddle: string; answer: string[]; order: string[] }[] = [
  {
    riddle: "Найди подпорку, лекарство и знак заверения.",
    answer: ["crutch", "plantain", "stamp"],
    order: ["crutch", "pelmeni", "cup", "bsod", "plantain", "cat", "stamp", "printer", "docx", "patch", "testprod", "emptyact"]
  },
  {
    riddle: "Найди обед разработчика, чашку тимлида и пушистого коллегу.",
    answer: ["pelmeni", "cup", "cat"],
    order: ["docx", "pelmeni", "stamp", "cat", "printer", "cup", "crutch", "emptyact", "testprod", "bsod", "patch", "plantain"]
  },
  {
    riddle: "Найди то, что падает в пятницу, то, что это чинит, и файл без финала.",
    answer: ["bsod", "patch", "docx"],
    order: ["plantain", "bsod", "printer", "docx", "cat", "patch", "cup", "testprod", "pelmeni", "stamp", "emptyact", "crutch"]
  },
  {
    riddle: "Найди машину для замечаний, полигон перед продом и документ без подписи.",
    answer: ["printer", "testprod", "emptyact"],
    order: ["testprod", "cup", "emptyact", "stamp", "printer", "crutch", "docx", "pelmeni", "cat", "plantain", "bsod", "patch"]
  },
  {
    riddle: "Найди лекарство от прода, подпорку для него и место, где он не падает.",
    answer: ["plantain", "crutch", "testprod"],
    order: ["cat", "plantain", "stamp", "crutch", "docx", "testprod", "pelmeni", "bsod", "printer", "patch", "cup", "emptyact"]
  },
  {
    riddle: "Найди печать бюрократа, обед на 18:59 и то, что зависло навсегда.",
    answer: ["stamp", "pelmeni", "bsod"],
    order: ["printer", "bsod", "cup", "patch", "pelmeni", "emptyact", "stamp", "crutch", "testprod", "plantain", "docx", "cat"]
  },
  {
    riddle: "Найди пушистого ревьюера, последнюю версию документа и его принтер.",
    answer: ["cat", "docx", "printer"],
    order: ["emptyact", "cat", "crutch", "cup", "docx", "stamp", "printer", "plantain", "pelmeni", "patch", "bsod", "testprod"]
  }
];

export const CAPTCHA_HINTS = {
  start: "По одной вещи на каждую подсказку.",
  picked: "Можно снять выбор повторным нажатием.",
  full: "Проверь три ответа — лишний предмет сбросит выбор.",
  wrong: "Прочти все три подсказки перед выбором."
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

// ---- Round 4: intercept the remarks ----------------------------------------------------------
/** Yellow sheets on their way to the customer — tap them before the tray. */
export const SHEETS_OUTGOING = ["Пустое поле", "Нет подписей", "Нет схемы", "Нет приложений", "Уточнить название", "Сверить цифры", "Забыли подпись"];
/** Grey internal copies — leave them alone. */
export const SHEETS_INTERNAL = ["Копия для команды", "Черновик отдела"];
/** Yellow sheets the player has to catch before the timer runs out. */
export const SHEETS_TARGET = 6;
/** Two yellow sheets travel at a time: three batches of two. */
export const SHEETS_BATCH = 2;
