// CU-03 RF-AN-01 RF-AN-02 RF-AN-04 RF-AN-06 RF-US-22 RF-US-29
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import {
  Card,
  CardBody,
  Disclosure,
  Empty,
  Facts,
  Field,
  Input,
  LinkButton,
} from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import { reviewOf } from "../reviewOf";
import { useAnomalies } from "../useAnomalies";
import { ConfirmNote } from "./ConfirmNote";
import { ReviewNote } from "./ReviewNote";
import { AnomalyDetail } from "./AnomalyDetail";
import { AnomalyHead } from "./AnomalyHead";
import { needsComment } from "../needsComment";
import { ResolveButtons } from "./ResolveButtons";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomalySide.module.css";

// Who and when (the first time and the last, RF-AN-06), and the way to the operation it comes from, if any (RF-AN-01).
const Origin = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const navigate = useNavigate();
  const rows: [string, ComponentChildren][] = [[anomaly.repeats ? "La primera vez" : "Cuándo", anomaly.when]];
  if (anomaly.repeats) rows.push(["La última", anomaly.repeats.last]);
  rows.push(["Quién", anomaly.who]);
  if (anomaly.origin)
    rows.push([
      "Dónde",
      <LinkButton onClick={() => navigate(anomaly.origin)}>Abrir la operación</LinkButton>,
    ]);

  return (
    <Disclosure summary="Origen" value={`${anomaly.when} · ${anomaly.who}`} isInCard>
      <Facts rows={rows} />
    </Disclosure>
  );
};

// A reviewed one shows the comment it was closed with; an open one asks for it, optional when it is
// resolved in one tap (RF-AN-02).
const Comment = (props: {
  anomaly: Anomaly;
  value: string;
  onInput: (value: string) => void;
}): JSX.Element => (
  <Field
    label={props.anomaly.review || needsComment(props.anomaly) ? "Comentario" : "Comentario (opcional)"}
    for="anomaly-comment"
  >
    {props.anomaly.review ? (
      <p class={`${text.quiet} ${styles.comment}`}>{props.anomaly.review.comment}</p>
    ) : (
      <Input
        id="anomaly-comment"
        rows={3}
        maxLength={textLimits.anomalyComment}
        value={props.value}
        placeholder={
          anomalyKinds[props.anomaly.kind].hint ??
          "Por ejemplo: llamé al proveedor y quedó en mandar la lista nueva"
        }
        onInput={props.onInput}
      />
    )}
  </Field>
);

// The open anomaly; a new one pops in.
// RF-AN-04 RF-US-22: resolving it, and its comment, ask for its kind's permission to review (one that is exclusive
// says it asks to confirm who acts, RF-US-29); how it was resolved, anyone who sees it.
const SideCard = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const [comment, setComment] = useState("");
  const canResolve = reviewOf(anomaly) !== "none";
  return (
    <Card
      tag="aside"
      isScroll
      isPop
      isFootStacked
      isFootLoose
      foot={
        (canResolve || anomaly.review) && (
          <>
            <ConfirmNote anomaly={anomaly} />
            <ResolveButtons anomaly={anomaly} comment={comment} />
          </>
        )
      }
    >
      <CardBody gap="s4">
        <AnomalyHead anomaly={anomaly} />
        <AnomalyDetail anomaly={anomaly} />
        <Origin anomaly={anomaly} />
        {(canResolve || anomaly.review) && <Comment anomaly={anomaly} value={comment} onInput={setComment} />}
        <ReviewNote anomaly={anomaly} />
      </CardBody>
    </Card>
  );
};

export const AnomalySide = (): JSX.Element => {
  const anomaly = useAnomalies().opened.value;
  if (!anomaly)
    return (
      <Card tag="aside" isScroll isPop>
        <Empty icon="shield-check" class={styles.empty}>
          <div class={text.quiet}>Cuando algo salga distinto de lo esperado, aparece acá.</div>
        </Empty>
      </Card>
    );
  return <SideCard key={anomaly.id} anomaly={anomaly} />;
};
