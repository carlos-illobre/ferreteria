// CU-03 RF-AN-01 RF-AN-02 RF-AN-04 RF-US-22 RF-US-29
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Card, CardBody, Icon, Input, LinkButton, Page } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import { reviewOf } from "../reviewOf";
import { useAnomalies } from "../useAnomalies";
import { AnomalyDetail } from "./AnomalyDetail";
import { AnomalyHead } from "./AnomalyHead";
import { needsComment } from "../needsComment";
import { ResolveButtons } from "./ResolveButtons";
import { ConfirmNote } from "./ConfirmNote";
import { ReviewNote } from "./ReviewNote";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./AnomalyPage.module.css";

// When, who and the way to the operation (if any), in one line under the card.
const Meta = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.meta}>
      <Icon name="clock" size="s" />
      {`${anomaly.when} · ${anomaly.who}`}
      {anomaly.origin && (
        <LinkButton class={styles.link} onClick={() => navigate(anomaly.origin)}>
          Ver la operación
        </LinkButton>
      )}
    </div>
  );
};

const Body = (props: {
  anomaly: Anomaly;
  comment: string;
  onComment: (value: string) => void;
}): JSX.Element => (
  <>
    <Card>
      <CardBody>
        <AnomalyHead anomaly={props.anomaly} />
        <AnomalyDetail anomaly={props.anomaly} />
      </CardBody>
    </Card>
    <Meta anomaly={props.anomaly} />
    {props.anomaly.review ? (
      <p class={styles.comment}>{props.anomaly.review.comment}</p>
    ) : (
      reviewOf(props.anomaly) !== "none" && (
        <Input
          rows={3}
          maxLength={textLimits.anomalyComment}
          value={props.comment}
          placeholder={
            needsComment(props.anomaly) ? "Comentario para marcarla revisada" : "Comentario (opcional)"
          }
          onInput={props.onComment}
        />
      )
    )}
    <ReviewNote anomaly={props.anomaly} />
  </>
);

// An anomaly on the phone: the side card of the computer in a page pushed from the side; resolving
// closes it and the row leaves the list.
export const AnomalyPage = (): JSX.Element | null => {
  const store = useAnomalies();
  const [comment, setComment] = useState("");
  const anomaly = store.items.value.find(({ id }) => id === store.pageId.value);
  if (!anomaly) return null;
  const close = (): void => {
    store.pageId.value = null;
    setComment("");
  };
  // RF-AN-04 RF-US-22: resolving it asks for its kind's permission to review.
  const foot =
    anomaly.review || reviewOf(anomaly) === "none" ? undefined : (
      <>
        <ConfirmNote anomaly={anomaly} />
        <ResolveButtons anomaly={anomaly} comment={comment} onDone={close} />
      </>
    );
  return (
    <Page
      title={anomalyKinds[anomaly.kind].label}
      back="Anomalías"
      foot={foot}
      isFootStacked
      isStaggered
      onClose={close}
    >
      <Body anomaly={anomaly} comment={comment} onComment={setComment} />
    </Page>
  );
};
