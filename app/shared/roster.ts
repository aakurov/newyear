import type { CharacterDef, RoundMeta } from "./types.js";

export const CHARACTERS: CharacterDef[] = [
  {
    id: "nikita",
    name: "Никита",
    shortName: "Никита",
    roleTitle: "Хранитель ГОСТа",
    photoUrl: "/assets/photos/nikita.jpg",
    accent: "#2563EB",
    bio: "Принёс подписанные акты ФГИС ТП — и потерял их за 3 секунды."
  },
  {
    id: "lesha",
    name: "Лёша Мушкарев",
    shortName: "Лёша",
    roleTitle: "Мистер Спокойствие",
    photoUrl: "/assets/photos/lesha_mushkarev.jpg",
    accent: "#0D9488",
    bio: "Невозмутим даже за 5 минут до сдачи в прод."
  },
  {
    id: "denis",
    name: "Денис Рукосуев",
    shortName: "Денис",
    roleTitle: "Агент Солнцезащита",
    photoUrl: "/assets/photos/denis_rukosuev.jpg",
    accent: "#D97706",
    bio: "Закрывает баги, не снимая янтарных очков."
  },
  {
    id: "dima",
    name: "Дима Годван",
    shortName: "Дима",
    roleTitle: "Стратег в Белом",
    photoUrl: "/assets/photos/dima_godvan.jpg",
    accent: "#4F46E5",
    bio: "Всегда свеж, собран и с трекером пульса."
  },
  {
    id: "irina",
    name: "Ирина Юрьевна",
    shortName: "Ирина Юрьевна",
    roleTitle: "Красная Молния",
    photoUrl: "/assets/photos/irina_yuryevna.jpg",
    accent: "#DC2626",
    bio: "Может одним взглядом согласовать любой акт."
  },
  {
    id: "andrey",
    name: "Андрей Куров",
    shortName: "Андрей",
    roleTitle: "Хранитель Созвонов",
    photoUrl: "/assets/photos/andrey_kurov.jpg",
    accent: "#4D7C0F",
    bio: "Всегда в наушнике на прямой связи с космосом."
  },
  {
    id: "tatyana",
    name: "Татьяна Кашина",
    shortName: "Татьяна",
    roleTitle: "Мастер Порядка",
    photoUrl: "/assets/photos/tatyana_kashina.jpg",
    accent: "#9333EA",
    bio: "Найдёт потерянную подпись в любом хаосе."
  },
  {
    id: "maks",
    name: "Макс Покатайкин",
    shortName: "Макс",
    roleTitle: "Повелитель Чаепития",
    photoUrl: "/assets/photos/maks_pokataikin.jpg",
    accent: "#334155",
    bio: "Не выпустит белую чашечку даже при падении прода."
  }
];

export const ROUNDS: Record<1 | 2 | 3 | 4, RoundMeta> = {
  1: {
    id: 1,
    title: "Атака Приглашений на Созвон",
    subtitle: "Раунд 1 из 4 • Бесячий календарь",
    durationSec: 20,
    hostPrompt: "Экран завалило созвонами! Поймай убегающий синий крестик 3 раза — или добавь коллегу в копию!",
    mulyazhTaunt: "Хе-хе! Срочный дейлик в 18:59! Отклони, если догонишь кнопку!"
  },
  2: {
    id: 2,
    title: "Проверка на Нейросеть",
    subtitle: "Раунд 2 из 4 • Капча ФГИС ТП",
    durationSec: 20,
    hostPrompt: "Выбери 2 вещи, на которых держится весь прод ФГИС ТП — иначе коллегу забанит как бота!",
    mulyazhTaunt: "Докажите, что вы не ИИ! Код 418 уже ждёт!"
  },
  3: {
    id: 3,
    title: "Проклятый Калькулятор Деплоя",
    subtitle: "Раунд 3 из 4 • Спасение базы",
    durationSec: 22,
    hostPrompt: "Срочно выставь стабильность ровно 13 (кнопками +5, -2 и ×2), пока не сработал DROP DATABASE!",
    mulyazhTaunt: "Переберёшь выше 20 — всё сбросится в ноль! Или просто задеплой в пятницу!"
  },
  4: {
    id: 4,
    title: "Документация ИБ (Том 47)",
    subtitle: "ФИНАЛ • Раунд 4 из 4",
    durationSec: 20,
    hostPrompt: "Доскролль регламент ИБ до самого низа и забери акты! Не задевай красные сноски!",
    mulyazhTaunt: "Никто ещё не дочитал регламент ИБ до конца! Подпиши за коллегу и беги!"
  }
};

export const SHOUT_PRESETS = [
  "МУЛЯЖ, НЕ ДЕПЛОЙ! 🚫",
  "ЖМИ КРЕСТИК! ❌",
  "СЛИВАЙ ЕГО! 😈",
  "НЕ ПО ГОСТУ! 📜",
  "СПАСИ МЕНЯ! 😱",
  "ЭТО НЕ БАГ, А ФИЧА! 🐛"
];
