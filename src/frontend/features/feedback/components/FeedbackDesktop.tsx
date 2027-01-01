// CU-17 RF-EM-02 RF-EM-03 RF-EM-07
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Columns, Help, Toolbar } from "@modules/ui-kit/client/ui/index";
import { FeedbackList } from "./FeedbackList";
import { KindSegmented, StateChips } from "./FeedbackFilters";
import { FeedbackSide } from "./FeedbackSide";
import styles from "./FeedbackDesktop.module.css";

const WhatHelp = (): JSX.Element => {
  const canReview = canDo("feedback.manage");
  return (
    <Help title="Sugerencias" width={360}>
      <p>
        Acá queda todo lo que {canReview ? "avisaron" : "avisaste"}: <b>errores</b> (algo que no anduvo) y{" "}
        <b>mejoras</b> (ideas para que ande mejor).
      </p>
      <p>
        Se avisa desde cualquier pantalla con el botón <b>de mensaje</b> de la cabecera: la captura de esa
        pantalla ya va adjunta.
      </p>
      {canReview && (
        <p>
          Cuando algo se arregla en una versión nueva, marcalo <b>Hecho</b>; si no se va a hacer,{" "}
          <b>Descartado</b>.
        </p>
      )}
    </Help>
  );
};

// The computer: the reports with their filters on the left; the open one, with its captures, on the right.
export const FeedbackDesktop = (): JSX.Element => (
  <Columns side={<FeedbackSide />} sideWidth="420px" mainRows="auto minmax(0, 1fr)">
    <Toolbar isWrapping>
      <StateChips />
      <WhatHelp />
      <KindSegmented class={styles.kinds} />
    </Toolbar>
    <FeedbackList />
  </Columns>
);
