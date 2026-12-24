// P-21 RF-AU-04 a RF-AU-08 RF-AU-19: an entry opened: Quién, Qué, A quién o a qué, Cuándo, Dónde y Por qué.
import type { ComponentChildren, JSX } from "preact";
import { Facts } from "@modules/ui-kit/client/ui/index";
import { targetNamed, targetToday } from "../activityTargets";
import type { ActivityEntry, ActivityReason } from "@shared/audit/types";
import { ActivityChanges } from "./ActivityChanges";
import styles from "./ActivityDetail.module.css";

const Two = ({ main, sub }: { main: ComponentChildren; sub?: ComponentChildren }): JSX.Element => (
  <span class={styles.two}>
    <span>{main}</span>
    {sub && <small>{sub}</small>}
  </span>
);

// «los roles «Mostrador» y «Encargado»».
const rolesText = (roles: readonly string[]): string => {
  const quoted = roles.map((role) => `«${role}»`);
  return quoted.length === 1
    ? `el rol ${quoted[0]}`
    : `los roles ${quoted.slice(0, -1).join(", ")} y ${quoted.at(-1)}`;
};

const Reason = ({ reason }: { reason: ActivityReason }): JSX.Element => (
  <Two
    main={`Con el permiso «${reason.permission}», que le daba ${rolesText(reason.roles)}`}
    sub={
      reason.confirmation && `Confirmó que era quien hacía el cambio: ${reason.confirmation.toLowerCase()}`
    }
  />
);

const Whom = ({ entry }: { entry: ActivityEntry }): JSX.Element => (
  <span class={styles.lines}>
    {entry.shown.map((target) => {
      const today = targetToday(target);
      return (
        <span key={`${target.kind}:${target.id}`}>
          {targetNamed(target)}
          {today && <span class={styles.today}>{` (hoy: ${today})`}</span>}
        </span>
      );
    })}
  </span>
);

const hasWhat = ({ changes, summary }: ActivityEntry): boolean => changes.length > 0 || summary.length > 0;

export const ActivityFacts = ({ entry }: { entry: ActivityEntry }): JSX.Element => {
  const rows: [string, ComponentChildren][] = [
    ["Quién", <Two main={entry.who.name} sub={entry.who.email} />],
  ];
  if (hasWhat(entry)) rows.push(["Qué", <ActivityChanges entry={entry} />]);
  if (entry.shown.length) rows.push(["A quién o a qué", <Whom entry={entry} />]);
  rows.push(
    [
      "Cuándo",
      <Two main={entry.serverAt} sub={entry.deviceAt && `Según el dispositivo: ${entry.deviceAt}`} />,
    ],
    [
      "Dónde",
      <Two
        main={`${entry.where.device} · Pantalla ${entry.where.screen}`}
        sub={`Sesión ${entry.where.session} · IP ${entry.where.ip}`}
      />,
    ],
    [
      "Por qué",
      entry.reasons.length ? (
        <span class={styles.lines}>
          {entry.reasons.map((reason) => (
            <Reason key={reason.permission} reason={reason} />
          ))}
        </span>
      ) : (
        "Lo puede hacer cualquiera que entra"
      ),
    ],
  );
  return <Facts rows={rows} class={styles.facts} />;
};
