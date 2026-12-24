// P-21 RF-AU-04 a RF-AU-08 RF-AU-19: an entry opened: Quién, Qué, A quién o a qué, Cuándo, Dónde y Por qué.
import type { ComponentChildren, JSX } from "preact";
import { Facts, ForeignText } from "@modules/ui-kit/client/ui/index";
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

// «los roles «Mostrador» y «Encargado»»; each name as somebody wrote it, isolated (S4 UI-3): a name can not imitate
// the phrase around it.
const quoted = (role: string): JSX.Element => (
  <span key={role}>
    «<ForeignText>{role}</ForeignText>»
  </span>
);

const rolesText = (roles: readonly string[]): ComponentChildren => {
  const [last, ...before] = [...roles].reverse().map(quoted);
  if (!before.length) return <>el rol {last}</>;
  const others = before.reverse().flatMap((one, index) => (index ? [", ", one] : [one]));
  return (
    <>
      los roles {others} y {last}
    </>
  );
};

const Reason = ({ reason }: { reason: ActivityReason }): JSX.Element => (
  <Two
    main={
      <>
        Con el permiso «{reason.permission}»
        {reason.roles.length > 0 && <>, que le daba {rolesText(reason.roles)}</>}
      </>
    }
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
        <span key={`${target.kind}:${target.id}`} class={styles.two}>
          <span>
            <ForeignText>{targetNamed(target)}</ForeignText>
            {today && (
              <span class={styles.today}>
                {" (hoy: "}
                <ForeignText>{today}</ForeignText>)
              </span>
            )}
          </span>
          {/* S4 UI-12: a person's email in small under the name, as «Quién», so two of the same name read apart. */}
          {target.email && <small>{target.email}</small>}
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
