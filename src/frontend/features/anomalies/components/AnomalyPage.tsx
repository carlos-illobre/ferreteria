// CU-03 RF-AN-01 RF-AN-02 RF-US-22
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Card, CardBody, Icon, Input, LinkButton, Page } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import { useAnomalies } from "../useAnomalies";
import { AnomalyDetail } from "./AnomalyDetail";
import { AnomalyHead } from "./AnomalyHead";
import { ResolveButtons, needsComment } from "./ResolveButtons";
import styles from "./AnomalyPage.module.css";

// When, who and the way to the operation, in one line under the card.
const Meta = ({ anomaly }: { anomaly: Anomaly }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.meta}>
      <Icon name="clock" size="s" />
      {`${anomaly.when} · ${anomaly.who}`}
      <LinkButton class={styles.link} onClick={() => navigate(anomaly.origin)}>
        Ver la operación
      </LinkButton>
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
      canDo("anomalies.resolve") && (
        <Input
          rows={3}
          value={props.comment}
          placeholder={
            needsComment(props.anomaly) ? "Comentario para marcarla revisada" : "Comentario (opcional)"
          }
          onInput={props.onComment}
        />
      )
    )}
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
  // RF-US-22: resolving it asks for «Resolver anomalías».
  const foot =
    anomaly.review || !canDo("anomalies.resolve") ? undefined : (
      <ResolveButtons anomaly={anomaly} comment={comment} onDone={close} />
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
