// RF-LP-02 RF-CF-16 (S3 SRV-2): the GitHub project the requests' key works on, next to the key. It is no secret: it
// shows as it is, with how to change it; without one, the key waits for it, since it is tested there.
import type { JSX } from "preact";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import styles from "./SecretRow.module.css";

export interface IssuesRepoLineProps {
  repo: string | null;
  onChange: () => void;
}

export const IssuesRepoLine = ({ repo, onChange }: IssuesRepoLineProps): JSX.Element => {
  if (!repo)
    return (
      <p class={styles.first}>
        Primero hay que cargar el proyecto de GitHub de los pedidos: la clave se prueba ahí.{" "}
        <LinkButton onClick={onChange}>Cargar el proyecto</LinkButton>
      </p>
    );
  return (
    <span class={styles.project}>
      Proyecto de GitHub: <b class={styles.repo}>{repo}</b>{" "}
      <LinkButton onClick={onChange}>Cambiar</LinkButton>
    </span>
  );
};
