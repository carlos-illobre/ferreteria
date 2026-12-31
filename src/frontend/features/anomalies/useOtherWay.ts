// RF-AN-02 RF-CO-08 RF-LP-02: the button that is not the suggested way.
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import type { Anomaly } from "@shared/anomalies/types";
import { needsComment } from "./needsComment";
import { useAnomalies } from "./useAnomalies";

// RF-CO-08: a provisional product's other way opens the product finder.
export const CHOOSE = "Elegir otro";
// RF-LP-02: it deletes the file, so it asks first.
const DISCARD = "Descartar la planilla";

export interface OtherWay {
  onOther: () => void;
  // What it opened: the product finder, or the question before discarding.
  asking: "product" | "discard" | null;
  onPick: (product: { id: string; name: string }) => void;
  onDiscard: () => void;
  onClose: () => void;
}

const askOf = ({ alt }: Anomaly): OtherWay["asking"] => {
  if (alt === CHOOSE) return "product";
  return alt === DISCARD ? "discard" : null;
};

// It goes to the operation («Ver la venta») without a one-tap way, opens the product finder («Elegir otro»), asks
// («Descartar la planilla») or resolves in one tap. The phone's page closes (onDone) once it is decided.
export const useOtherWay = (anomaly: Anomaly, comment: string, onDone?: () => void): OtherWay => {
  const store = useAnomalies();
  const navigate = useNavigate();
  const [asking, setAsking] = useState<OtherWay["asking"]>(null);
  const resolve = (): void => {
    setAsking(null);
    onDone?.();
    if (needsComment(anomaly)) navigate(anomaly.origin);
    else store.resolve(anomaly, "other", comment.trim());
  };
  return {
    onOther: () => {
      const ask = askOf(anomaly);
      if (ask) setAsking(ask);
      else resolve();
    },
    asking,
    onPick: (product) => {
      setAsking(null);
      onDone?.();
      store.link(anomaly, product, comment.trim());
    },
    onDiscard: resolve,
    onClose: () => setAsking(null),
  };
};
