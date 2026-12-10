import type { GameState, RoundId } from "../../../shared/types";
import { CHASE_TARGET } from "../../../shared/games";
import { clock } from "../../../shared/roster";
import { HEADS, PhoneHead } from "./PhoneUi";
import { usePreload } from "../../lib/hooks";

const CHASE_IMAGES = ["mulyazh-run", "mulyazh-tapped", "client-man", "client-woman", "folder", "inbox"].map(name => `/assets/chase/${name}.webp`);

const RULES: Record<RoundId, { title: string; art: string; steps: [string, string, string] }> = {
  1: {
    title: "Завал созвонов",
    art: "calendar",
    steps: ["Жми синий крестик на верхнем окне.", "Новые созвоны всплывают. Закрой их все.", "В Jira выбери «Готово» и подтверди."]
  },
  2: {
    title: "Капча ФГИС ТП",
    art: "cage",
    steps: ["Прочитай подсказку над сеткой.", "Выбери три подходящих предмета.", "Нажми «Проверить три ответа»."]
  },
  3: {
    title: "Подключи серверы",
    art: "server",
    steps: ["Найди нужные пары в схеме.", "Для каждой пары нажми кабель, затем порт.", "Нажми «Подать питание», затем «Запустить прод»."]
  },
  4: {
    title: "Перехват замечаний",
    art: "mulyazh-run",
    steps: ["Найди Муляжа с папкой на дорожке.", "Нажми на него, пока он не добежал до лотка.", `Перехвати все ${CHASE_TARGET} замечания. С каждым разом он быстрее!`]
  }
};

export default function RoundRules({ state }: { state: GameState }) {
  const round = state.currentRound ?? 1;
  usePreload(round === 4 ? CHASE_IMAGES : []);
  const rules = RULES[round];
  const [bg, line] = HEADS.round[round - 1].split("|");

  return (
    <>
      <PhoneHead bg={bg} line={line} title={`Раунд ${round} из 4`} />
      <main className="p-rules">
        <h1>{rules.title}</h1>
        <img src={round === 4 ? "/assets/chase/mulyazh-run.webp" : `/assets/art/trap-${rules.art}.webp`} alt="" />
        <section aria-labelledby="round-rules-heading">
          <h2 id="round-rules-heading">Как играть</h2>
          <ol>
            {rules.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
        <div className="p-rules-countdown" role="timer">
          Старт через <b>{clock(state.timerLeft)}</b>
        </div>
      </main>
    </>
  );
}
