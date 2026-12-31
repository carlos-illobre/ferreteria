// CU-19 RF-US-18 RF-US-20 RF-US-26 RF-US-29
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, GroupHead, Notice, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import { roleLimits } from "@shared/roles/roleLimits";
import type { RoleChoice } from "@shared/roles/types";
import { confirmNoteOf, type RoleStep } from "@domain/RoleGiving/confirmNoteOf";
import { keptRoleNote } from "@domain/RoleGiving/keptRoleNote";
import { RoleCheck } from "./RoleCheck";
import styles from "./UserRoles.module.css";

export interface UserRolesSheetProps {
  user: AuthorizedUser;
  // The roles the one signed in may give or take to this person (canChangeRole): the others are not drawn.
  roles: RoleChoice[];
  onClose: () => void;
  // The roles the person keeps; they are given and taken one by one (RF-US-27).
  onSave: (roles: string[]) => void;
}

const differ = (one: string[], other: string[]): string[] => [
  ...one.filter((id) => !other.includes(id)),
  ...other.filter((id) => !one.includes(id)),
];

// What saving gives and takes.
const stepsOf = (roles: RoleChoice[], changed: string[], picked: string[]): RoleStep[] =>
  roles.filter(({ id }) => changed.includes(id)).map((role) => ({ role, isGiven: picked.includes(role.id) }));

interface GroupProps {
  title: string;
  roles: RoleChoice[];
  sheet: UserRolesSheetProps;
  picked: string[];
  onPick: (picked: string[]) => void;
}

// RF-US-26: at the limit only what the person has shows, to take some away.
const Group = ({ title, roles, sheet, picked, onPick }: GroupProps): JSX.Element | null => {
  const shown = roles.filter(({ id }) => picked.length < roleLimits.perPerson || picked.includes(id));
  if (!shown.length) return null;
  return (
    <section class={styles.group}>
      <GroupHead>{title}</GroupHead>
      {shown.map((role) => (
        <RoleCheck
          key={role.id}
          role={role}
          isChecked={picked.includes(role.id)}
          keptNote={keptRoleNote(sheet.user, role)}
          onChange={(isOn) => onPick(isOn ? [...picked, role.id] : picked.filter((id) => id !== role.id))}
        />
      ))}
    </section>
  );
};

// RF-US-26: at the limit, said first.
const AtMax = ({ picked }: { picked: string[] }): JSX.Element | null =>
  picked.length >= roleLimits.perPerson ? (
    <Notice tone="urgent" icon="circle-alert" isInline>
      {`Llegó al máximo de ${roleLimits.perPerson} roles: quitale uno para darle otro.`}
    </Notice>
  ) : null;

const Foot = (props: { isChanged: boolean; onClose: () => void; onSave: () => void }): JSX.Element => (
  <OverlayFoot back={{ onClick: props.onClose }}>
    <Button
      data-shortcut="window.main"
      data-shortcut-ask
      variant="primary"
      offWhy={props.isChanged ? null : "No hay cambios para guardar."}
      onClick={props.onSave}
    >
      Guardar
    </Button>
  </OverlayFoot>
);

// The roles of one person, to tick and untick; a change of power asks to confirm who does it (RF-US-29).
export const UserRolesSheet = (props: UserRolesSheetProps): JSX.Element => {
  const { user, roles, onClose, onSave } = props;
  const had = user.roles ?? [];
  const [picked, setPicked] = useState(had);
  const changed = differ(picked, had);
  const confirmNote = confirmNoteOf(user, stepsOf(roles, changed, picked));
  const group = (title: string, of: RoleChoice[]): JSX.Element => (
    <Group title={title} roles={of} sheet={props} picked={picked} onPick={setPicked} />
  );
  const foot = <Foot isChanged={changed.length > 0} onClose={onClose} onSave={() => onSave(picked)} />;
  return (
    <Overlay
      title={user.isYou ? "Tus roles" : "Roles de la persona"}
      subtitle={user.email}
      icon="key-round"
      foot={foot}
      onClose={onClose}
    >
      <div class={styles.list}>
        <AtMax picked={picked} />
        {group(
          "Del sistema",
          roles.filter((role) => role.fixed),
        )}
        {group(
          "Del negocio",
          roles.filter((role) => !role.fixed),
        )}
        {confirmNote && (
          <Notice tone="info" icon="shield-check" isInline>
            {confirmNote}
          </Notice>
        )}
      </div>
    </Overlay>
  );
};
