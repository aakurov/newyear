import type { CharacterDef, RoundId, RoundMeta } from "./types.js";

/**
 * Asset conventions (all served from app/public/assets):
 *   portraits/{id}.png          small v3 cartoon face, < 25 KB, used on TV and phones
 *   sprites/{id}_{pose}.png     transparent full-body cut-out
 *   anim/{id}_{pose}.webp       AniCraft animation (transparent, looping)
 */
export const PORTRAITS = "/assets/portraits";
export const SPRITES = "/assets/sprites";
export const ANIM = "/assets/anim";
export const BG = "/assets/bg";

export const MULYAZH_PORTRAIT = `${PORTRAITS}/mulyazh.webp`;

export const spriteUrl = (id: string, pose: string) => `${SPRITES}/${id}_${pose}.png`;
export const animUrl = (id: string, pose: string) => `${ANIM}/${id}_${pose}.webp`;
export const charById = (id: string): CharacterDef | undefined => CHARACTERS.find((c) => c.id === id);

/** Accusative («кого?») of a player's short name — «слить Дениса», «спаси Ирину Юрьевну». */
export function accName(p: Pick<CharacterDef, "shortName" | "accName"> | null | undefined, fallback = "коллегу"): string {
  return p?.accName ?? p?.shortName ?? fallback;
}

/** Past-tense verb form that agrees with the player's gender — «поймал» / «поймала». */
export function did(p: Pick<CharacterDef, "female"> | null | undefined, male: string, female: string): string {
  return p?.female ? female : male;
}

/** Noun form that agrees with a Russian count — counted(1, "раз", "раза", "раз"), counted(3, …) → «3 раза». */
export function counted(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  const form = abs > 10 && abs < 20 ? many : last > 1 && last < 5 ? few : last === 1 ? one : many;
  return `${n} ${form}`;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: "nikita",
    name: "Никита",
    shortName: "Никита",
    accName: "Никиту",
    female: false,
    roleTitle: "Хранитель ГОСТа",
    portraitUrl: `${PORTRAITS}/nikita.png`,
    photoUrl: "/assets/photos/nikita.jpg",
    accent: "#2563EB",
    bio: "Принёс подписанные акты ФГИС ТП — и потерял их за 3 секунды."
  },
  {
    id: "lesha",
    name: "Лёша Мушкарев",
    shortName: "Лёша",
    accName: "Лёшу",
    female: false,
    roleTitle: "Мистер Спокойствие",
    portraitUrl: `${PORTRAITS}/lesha.png`,
    photoUrl: "/assets/photos/lesha_mushkarev.jpg",
    accent: "#0D9488",
    bio: "Невозмутим даже за 5 минут до сдачи в прод."
  },
  {
    id: "denis",
    name: "Денис Рукосуев",
    shortName: "Денис",
    accName: "Дениса",
    female: false,
    roleTitle: "Агент Солнцезащита",
    portraitUrl: `${PORTRAITS}/denis.png`,
    photoUrl: "/assets/photos/denis_rukosuev.jpg",
    accent: "#D97706",
    bio: "Закрывает баги, не снимая янтарных очков."
  },
  {
    id: "dima",
    name: "Дима Годван",
    shortName: "Дима",
    accName: "Диму",
    female: false,
    roleTitle: "Стратег в Белом",
    portraitUrl: `${PORTRAITS}/dima.png`,
    photoUrl: "/assets/photos/dima_godvan.jpg",
    accent: "#4F46E5",
    bio: "Всегда свеж, собран и с трекером пульса."
  },
  {
    id: "irina",
    name: "Ирина Юрьевна",
    shortName: "Ирина Юрьевна",
    accName: "Ирину Юрьевну",
    female: true,
    roleTitle: "Красная Молния",
    portraitUrl: `${PORTRAITS}/irina.png`,
    photoUrl: "/assets/photos/irina_yuryevna.jpg",
    accent: "#DC2626",
    bio: "Может одним взглядом согласовать любой акт."
  },
  {
    id: "andrey",
    name: "Андрей Куров",
    shortName: "Андрей",
    accName: "Андрея",
    female: false,
    roleTitle: "Хранитель Созвонов",
    portraitUrl: `${PORTRAITS}/andrey.png`,
    photoUrl: "/assets/photos/andrey_kurov.jpg",
    accent: "#4D7C0F",
    bio: "Всегда в наушнике на прямой связи с космосом."
  },
  {
    id: "tatyana",
    name: "Татьяна Кашина",
    shortName: "Татьяна",
    accName: "Татьяну",
    female: true,
    roleTitle: "Мастер Порядка",
    portraitUrl: `${PORTRAITS}/tatyana.png`,
    photoUrl: "/assets/photos/tatyana_kashina.jpg",
    accent: "#9333EA",
    bio: "Найдёт потерянную подпись в любом хаосе."
  },
  {
    id: "maks",
    name: "Макс Покатайкин",
    shortName: "Макс",
    accName: "Макса",
    female: false,
    roleTitle: "Повелитель Чаепития",
    portraitUrl: `${PORTRAITS}/maks.png`,
    photoUrl: "/assets/photos/maks_pokataikin.jpg",
    accent: "#334155",
    bio: "Не выпустит белую чашечку даже при падении прода."
  }
];

/** The four IT locations of the adventure (order = round order). */
export const ROUNDS: Record<RoundId, RoundMeta> = {
  1: {
    id: 1,
    title: "Атака Приглашений на Созвон",
    place: "Мост Дедлайнов",
    subtitle: "Раунд 1 из 4 • Бесячий календарь",
    durationSec: 18,
    hostPrompt:
      "Экран завалило созвонами! Поймай убегающий синий крестик 3 раза — или добавь коллегу в копию!",
    mulyazhTaunt: "Хе-хе! Срочный дейлик в 18:59! Отклони, если догонишь кнопку!",
    bgUrl: `${BG}/r1.jpg`
  },
  2: {
    id: 2,
    title: "Проверка на Нейросеть",
    place: "Клетка Капчи",
    subtitle: "Раунд 2 из 4 • Капча ФГИС ТП",
    durationSec: 18,
    hostPrompt:
      "Выбери 2 вещи, на которых держится весь прод ФГИС ТП — иначе коллегу забанит как бота!",
    mulyazhTaunt: "Докажите, что вы не ИИ! Код 418 уже ждёт!",
    bgUrl: `${BG}/r2.jpg`
  },
  3: {
    id: 3,
    title: "Проклятый Калькулятор Деплоя",
    place: "Зал Деплоя",
    subtitle: "Раунд 3 из 4 • Спасение базы",
    durationSec: 20,
    hostPrompt:
      "Срочно выставь стабильность ровно 13 (кнопками +5, −2 и ×2), пока не сработал DROP DATABASE!",
    mulyazhTaunt: "Переберёшь выше 20 — всё сбросится в ноль! Или просто задеплой в пятницу!",
    bgUrl: `${BG}/r3.jpg`
  },
  4: {
    id: 4,
    title: "Документация ИБ (Том 47)",
    place: "Логово Муляжа",
    subtitle: "ФИНАЛ • Раунд 4 из 4",
    durationSec: 18,
    hostPrompt:
      "Доскролль регламент ИБ до самого низа и забери акты! Не задевай красные сноски!",
    mulyazhTaunt: "Никто ещё не дочитал регламент ИБ до конца! Подпиши за коллегу и беги!",
    bgUrl: `${BG}/r4.jpg`
  }
};

export const ROUND_IDS: RoundId[] = [1, 2, 3, 4];

/** Absurd 3×3 captcha. The prod "holds" on a crutch + a plantain leaf (Max's cup also counts). */
export const CAPTCHA_TILES: { id: string; label: string; emoji: string; valid: boolean }[] = [
  { id: "crutch", label: "Костыль", emoji: "🩼", valid: true },
  { id: "plantain", label: "Подорожник", emoji: "🌿", valid: true },
  { id: "cup", label: "Чашка Макса", emoji: "☕", valid: true },
  { id: "pelmeni", label: "Пельмень", emoji: "🥟", valid: false },
  { id: "bsod", label: "Синий экран", emoji: "💻", valid: false },
  { id: "cat", label: "Кот в худи", emoji: "🐱", valid: false },
  { id: "stamp", label: "Печать", emoji: "🔖", valid: false },
  { id: "printer", label: "Принтер", emoji: "🖨️", valid: false },
  { id: "doc", label: "финал_2.docx", emoji: "📄", valid: false }
];

export const CAPTCHA_TILES_BY_ID = Object.fromEntries(CAPTCHA_TILES.map((t) => [t.id, t]));

export function isCaptchaValid(selected: string[]): boolean {
  if (selected.length !== 2) return false;
  const hasCrutch = selected.includes("crutch");
  const hasSupport = selected.includes("plantain") || selected.includes("cup");
  return hasCrutch && hasSupport;
}

export const SHOUT_PRESETS = [
  "ЖМИ КРЕСТИК! ❌",
  "ЭТО БАГ! 🐛",
  "СЛИВАЙ ЕГО! 😈",
  "ПЕРЕЗАГРУЗИ РОУТЕР! 📶",
  "МУЛЯЖ, НЕ ДЕПЛОЙ! 🚫",
  "НЕ ПО ГОСТУ! 📜",
  "СПАСИ МЕНЯ! 😱",
  "ЭТО ФИЧА! ✨"
];
