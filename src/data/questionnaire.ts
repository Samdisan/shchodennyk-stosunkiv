export interface Area {
  id: string;
  title: string;
  icon: string;
  items: { id: string; text: string; skippable?: boolean }[];
}

export const SCALE = ["Зовсім ні", "Скоріше ні", "Посередині", "Скоріше так", "Повністю так"];

export const AREAS: Area[] = [
  {
    id: "trust", title: "Довіра", icon: "🤝",
    items: [
      { id: "trust1", text: "Мені спокійно, коли близька людина не на зв'язку." },
      { id: "trust2", text: "Я можу сказати правду й не боятися реакції." },
      { id: "trust3", text: "Ми робимо те, що пообіцяли одне одному." },
    ],
  },
  {
    id: "talk", title: "Розмови", icon: "💬",
    items: [
      { id: "talk1", text: "Про складне ми говоримо без крику й без мовчанки." },
      { id: "talk2", text: "Після сварки ми повертаємось до теми, а не робимо вигляд, що її не було." },
      { id: "talk3", text: "Мене чують, коли я кажу, що мені потрібно." },
    ],
  },
  {
    id: "intimacy", title: "Близькість", icon: "🫶",
    items: [
      { id: "int1", text: "Мене влаштовує, як часто в нас буває близькість, фізична й емоційна.", skippable: true },
      { id: "int2", text: "Я можу сказати про свої бажання й межі.", skippable: true },
      { id: "int3", text: "Після близькості мені спокійно й безпечно.", skippable: true },
    ],
  },
  {
    id: "home", title: "Побут і гроші", icon: "🏠",
    items: [
      { id: "home1", text: "Побутові справи ми ділимо справедливо." },
      { id: "home2", text: "Про гроші ми говоримо спокійно." },
      { id: "home3", text: "Великі рішення про витрати ми ухвалюємо разом." },
    ],
  },
  {
    id: "hobby", title: "Хобі й дозвілля", icon: "🎲",
    items: [
      { id: "hob1", text: "Є справи, які ми любимо робити разом." },
      { id: "hob2", text: "Мої особисті захоплення поважають." },
      { id: "hob3", text: "Ми знаходимо час один для одного, попри зайнятість." },
    ],
  },
  {
    id: "space", title: "Особистий простір", icon: "🌿",
    items: [
      { id: "sp1", text: "Мені вистачає простору для себе." },
      { id: "sp2", text: "Я можу побути сам чи сама й не відчувати провини." },
      { id: "sp3", text: "Ми поважаємо різні ритми й потреби." },
    ],
  },
  {
    id: "future", title: "Спільне майбутнє", icon: "🧭",
    items: [
      { id: "fu1", text: "Ми бачимо майбутнє схоже." },
      { id: "fu2", text: "Про переїзд, дітей і роботу ми говоримо чесно, навіть якщо думки різні." },
      { id: "fu3", text: "Мені подобається, куди ми рухаємось." },
    ],
  },
  {
    id: "support", title: "Підтримка", icon: "🛟",
    items: [
      { id: "su1", text: "Близька людина поруч, коли мені важко." },
      { id: "su2", text: "Я підтримую її, коли важко їй." },
      { id: "su3", text: "У складні періоди, як служба, відстань чи втрати, ми тримаємось разом." },
    ],
  },
];

export type Answers = Record<string, number>;

export function areaScore(area: Area, answers: Answers): number | null {
  const vals = area.items.map((i) => answers[i.id]).filter((v): v is number => typeof v === "number");
  if (!vals.length) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}
