import type { CharacterDef, PlayerState, RoundId, RoundMeta } from "./types.js";

/**
 * Asset conventions (all served from app/public/assets, built by scripts/build_art.py):
 *   portraits/{id}.webp          352×352 cartoon face on a cream disc, < 25 KB, used on TV and phones
 *   sprites/{id}_{pose}.webp     static 660 px cut-out (WebP, transparent) — fallback of a loop
 *   sprites/phone/{id}_{pose}.webp  the same figures for phone screens (< 45 KB)
 *   anim/{id}_{pose}.webp        AniCraft loop (transparent, looping)
 *   bg/*.webp, bg/phone/*.webp   illustrated scenes for TV and phones
 *   art/*.webp                   title ribbon, bushes, trap illustrations, the acts folder, Skippy,
 *                                and the story vignettes (the snatch of the acts)
 * Which files really exist is listed in artManifest.ts.
 */
export const PORTRAITS = "/assets/portraits";
export const SPRITES = "/assets/sprites";
export const ANIM = "/assets/anim";
export const BG = "/assets/bg";
export const ART = "/assets/art";

export const MULYAZH_PORTRAIT = `${PORTRAITS}/mulyazh.webp`;
export const SKIPPY_PORTRAIT = `${PORTRAITS}/skippy.webp`;
/** Skippy the paperclip as a transparent cut-out (art/skippy.webp). */
export const SKIPPY_ART = `${ART}/skippy.webp`;

export const spriteUrl = (id: string, pose: string) => `${SPRITES}/${id}_${pose}.png`;
export const stillUrl = (id: string, pose: string) => `${SPRITES}/${id}_${pose}.webp`;
export const phoneFigureUrl = (id: string, pose: string) => `${SPRITES}/phone/${id}_${pose}.webp`;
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

/** «Леша», «Леша и Дима», «Леша, Дима и Никита» — nominative, or accusative for «спаси кого». */
export function joinNames(players: (Pick<CharacterDef, "shortName" | "accName"> | null | undefined)[], accusative = false): string {
  const names = players.filter(Boolean).map((p) => (accusative ? accName(p) : p!.shortName));
  if (names.length === 0) return "коллеги";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} и ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} и ${names[names.length - 1]}`;
}

/** «5,2 с» — seconds with a decimal comma, the way the mockup prints them. */
export function formatSec(sec: number): string {
  return `${sec.toFixed(1).replace(".", ",")} с`;
}

/** «1-е место», «2-е место» … */
export function placeLabel(place: number): string {
  return `${place}-е место`;
}

/** mm:ss for a countdown («00:18»). */
export function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export const CHARACTERS: CharacterDef[] = [
  { id: "nikita", name: "Никита", shortName: "Никита", accName: "Никиту", female: false, portraitUrl: `${PORTRAITS}/nikita.webp`, photoUrl: "/assets/photos/nikita.jpg" },
  { id: "lesha", name: "Леша Мушкарев", shortName: "Леша", accName: "Лешу", female: false, portraitUrl: `${PORTRAITS}/lesha.webp`, photoUrl: "/assets/photos/lesha_mushkarev.jpg" },
  { id: "denis", name: "Денис Рукосуев", shortName: "Денис", accName: "Дениса", female: false, portraitUrl: `${PORTRAITS}/denis.webp`, photoUrl: "/assets/photos/denis_rukosuev.jpg" },
  { id: "dima", name: "Дима Годван", shortName: "Дима", accName: "Диму", female: false, portraitUrl: `${PORTRAITS}/dima.webp`, photoUrl: "/assets/photos/dima_godvan.jpg" },
  { id: "irina", name: "Ирина Юрьевна", shortName: "Ирина Юрьевна", accName: "Ирину Юрьевну", female: true, portraitUrl: `${PORTRAITS}/irina.webp`, photoUrl: "/assets/photos/irina_yuryevna.jpg" },
  { id: "andrey", name: "Андрей Куров", shortName: "Андрей", accName: "Андрея", female: false, portraitUrl: `${PORTRAITS}/andrey.webp`, photoUrl: "/assets/photos/andrey_kurov.jpg" },
  { id: "tatyana", name: "Татьяна Кашина", shortName: "Татьяна", accName: "Татьяну", female: true, portraitUrl: `${PORTRAITS}/tatyana.webp`, photoUrl: "/assets/photos/tatyana_kashina.jpg" },
  { id: "maks", name: "Макс Покатайкин", shortName: "Макс", accName: "Макса", female: false, portraitUrl: `${PORTRAITS}/maks.webp`, photoUrl: "/assets/photos/maks_pokataikin.jpg" }
];

/** The four traps on the way to the acts (order = round order). Game copy is written with «е» instead of «ё». */
export const ROUNDS: Record<RoundId, RoundMeta> = {
  1: {
    id: 1,
    title: "Завал созвонов",
    short: "Созвоны",
    durationSec: 30,
    phoneTitle: "Завал созвонов",
    skippyStart: "Муляж завалил команду созвонами и готовит звонок! Закройте окна, заглушите звонок и переведите задачу в «Готово».",
    skippyMid: "Муляж зовет всех на встречу! Кто заглушит звонок за 2,6 секунды, тот закроет задачу."
  },
  2: {
    id: 2,
    // the same name on the TV and on the phone: since sheet 12 the round is the captcha of ФГИС ТП
    title: "Капча ФГИС ТП",
    short: "Капча",
    durationSec: 28,
    phoneTitle: "Капча ФГИС ТП",
    skippyStart: "Муляж сломал вход в систему! Найдите два предмета, на которых держится прод ФГИС ТП.",
    skippyMid: "Муляж заклеил заказчиков наклейкой с усами! Снимите ее и проверьте два ответа."
  },
  3: {
    id: 3,
    title: "Прод не запускается",
    short: "Серверная",
    durationSec: 32,
    phoneTitle: "Подключи серверы",
    skippyStart: "Муляж отключил серверы! Подключите кабели по схеме — и не дайте ему перекусить кабель API.",
    skippyMid: "Муляж занес кусачки! Защелкните порт A1 за 2,6 секунды, чтобы спасти кабель API."
  },
  4: {
    id: 4,
    title: "Перехват замечаний",
    short: "Замечания",
    durationSec: 30,
    phoneTitle: "Перехват замечаний",
    skippyStart: "Муляж несет замечания заказчикам! Нажимайте на него, пока он бежит к лотку.",
    skippyMid: "После каждого перехвата Муляж ускоряется. Заберите все три замечания!"
  }
};

export const ROUND_IDS: RoundId[] = [1, 2, 3, 4];

/** Points for a finished task: 100 for closing it + 10 for every full second to spare. */
export function pointsFor(timeSec: number, durationSec: number): number {
  return 100 + 10 * Math.max(0, Math.floor(durationSec - timeSec));
}

/** The four shouts an eliminated player (or the audience) can send to the TV. */
export const SHOUT_PRESETS = ["Жми крестик!", "Это баг!", "Сливай его!", "Перезагрузи роутер!"];
