// The shop's hours in words (RF-CF-04, ADR-0048 §11.10): «lunes a viernes de 9 a 17 y sábado de 9 a 13», as the
// notice of a change and the initial value say them. Days next to each other with the same hours go together.
import type { ShopDay, ShopHours } from "./shopHours";

const names = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

interface Run {
  first: number;
  last: number;
  opening: ShopDay;
}

const timeText = (minute: number): string => {
  const hour = Math.floor(minute / 60);
  const rest = minute % 60;
  return rest === 0 ? String(hour) : `${hour}:${String(rest).padStart(2, "0")}`;
};

const isSame = (one: ShopDay, other: ShopDay): boolean =>
  one.opens === other.opens && one.closes === other.closes;

const runsOf = (hours: ShopHours): Run[] =>
  hours.reduce<Run[]>((runs, opening, day) => {
    const last = runs[runs.length - 1];
    if (!opening) return runs;
    if (last && last.last === day - 1 && isSame(last.opening, opening)) last.last = day;
    else runs.push({ first: day, last: day, opening });
    return runs;
  }, []);

const daysText = ({ first, last }: Run): string => {
  if (first === last) return `${names[first]}`;
  return `${names[first]} ${last === first + 1 ? "y" : "a"} ${names[last]}`;
};

const runText = (run: Run): string =>
  `${daysText(run)} de ${timeText(run.opening.opens)} a ${timeText(run.opening.closes)}`;

export const shopHoursText = (hours: ShopHours): string => {
  const texts = runsOf(hours).map(runText);
  if (texts.length === 0) return "cerrado todos los días";
  if (texts.length === 1) return texts.join("");
  return `${texts.slice(0, -1).join(", ")} y ${texts.slice(-1).join("")}`;
};
