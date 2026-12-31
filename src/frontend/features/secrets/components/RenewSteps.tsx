// RF-CF-27: how to get a key of GitHub that works here, step by step, for someone who did it once a year ago: renewing
// the one in use keeps its project and its permissions; a new one opens with its name, its year and its permission
// already filled in (GitHub reads them from the address), and only the project is left to choose. GitHub opens in
// another tab, which knows nothing of this one.
import type { ComponentChildren, JSX } from "preact";
import { githubKeysUrl, newKeyUrl } from "../githubKeysUrl";
import styles from "./RenewSteps.module.css";

export const KeyPageLink = ({
  href,
  children,
}: {
  href: string;
  children: ComponentChildren;
}): JSX.Element => (
  <a class={styles.link} href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

// The last step, where the person is reading: with the field in sight, or before opening its window.
export const PasteStep = ({ isFieldHere }: { isFieldHere: boolean }): JSX.Element => (
  <li>
    Volvé acá
    {isFieldHere ? (
      ""
    ) : (
      <>
        , tocá <b>Reemplazar</b>
      </>
    )}
    , pegala en «La clave» y tocá <b>Probar y guardar</b>.
  </li>
);

export const RenewSteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Abrí <KeyPageLink href={githubKeysUrl}>tus claves de GitHub</KeyPageLink> (en otra pestaña) y entrá en
      la que usa la aplicación. Si seguiste la guía, se llama «ferrebress-issues».
    </li>
    <li>
      Tocá <b>Regenerate token</b> y elegí que venza en un año. El proyecto y los permisos quedan como
      estaban.
    </li>
    <li>
      Copiá la clave nueva: empieza con «github_pat_» y GitHub la muestra una sola vez. Cargá la nueva
      enseguida: la anterior puede dejar de andar en el momento.
    </li>
    <PasteStep isFieldHere={false} />
  </ol>
);

export const NewKeySteps = ({
  repo,
  isFieldHere = false,
}: {
  repo: string | null;
  isFieldHere?: boolean;
}): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Abrí <KeyPageLink href={newKeyUrl(repo)}>una clave nueva en GitHub</KeyPageLink> (en otra pestaña). Ya
      viene con el nombre, un año de duración y el permiso.
    </li>
    <li>
      En <b>Repository access</b> elegí <b>Only select repositories</b> y marcá solo{" "}
      <b class={styles.repo}>{repo ?? "el proyecto de los pedidos"}</b>.
    </li>
    <li>
      Revisá que en <b>Permissions</b> diga <b>Issues: Read and write</b> y nada más. «Metadata» se agrega
      solo.
    </li>
    <li>
      Tocá <b>Generate token</b> y copiá la clave: empieza con «github_pat_» y GitHub la muestra una sola vez.
    </li>
    <PasteStep isFieldHere={isFieldHere} />
  </ol>
);
