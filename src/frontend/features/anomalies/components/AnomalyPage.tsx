// CU-03 RF-AN-01 RF-AN-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/motion/useNavigate";
import { Icon, Input, LinkButton, Page } from "@lib/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { anomalyKinds } from "../anomalyKinds";
import { useAnomalies } from "../useAnomalies";
import { AnomalyDetail } from "./AnomalyDetail";
import { AnomalyHead } from "./AnomalyHead";
import { ResolveButtons } from "./ResolveButtons";
import side from "./AnomalySide.module.css";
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
  <div class={styles.stack}>
    <div class={styles.card}>
      <AnomalyHead anomaly={props.anomaly} />
      <AnomalyDetail detail={props.anomaly.detail} />
    </div>
    <Meta anomaly={props.anomaly} />
    {props.anomaly.review ? (
      <p class={styles.comment}>{props.anomaly.review.comment}</p>
    ) : (
      <div class={side.area}>
        <Input
          rows={3}
          value={props.comment}
          placeholder="Comentario para marcarla revisada"
          onInput={props.onComment}
        />
      </div>
    )}
  </div>
);

// An anomaly on the phone: the side card of the computer in a page pushed from the side
// (anomalies.html Mock.page); resolving closes it and the row leaves the list.
export const AnomalyPage = (): JSX.Element | null => {
  const store = useAnomalies();
  const [comment, setComment] = useState("");
  const anomaly = store.items.value.find(({ id }) => id === store.pageId.value);
  if (!anomaly) return null;
  const close = (): void => {
    store.pageId.value = null;
    setComment("");
  };
  const foot = anomaly.review ? undefined : (
    <div class={styles.foot}>
      <ResolveButtons anomaly={anomaly} comment={comment} onDone={close} />
    </div>
  );
  return (
    <Page title={anomalyKinds[anomaly.kind].label} back="Anomalías" foot={foot} onClose={close}>
      <Body anomaly={anomaly} comment={comment} onComment={setComment} />
    </Page>
  );
};
