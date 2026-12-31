// CU-19 RF-US-38 RF-US-15
import type { JSX } from "preact";
import { PermissionRows } from "@domain/PermissionRows/PermissionRows";
import { Empty, GroupHead, LinkButton, Pill } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import type { UserAccess } from "@shared/userAccess/types";
import { accessSections, type AccessSection } from "../accessSections";
import { accessWords, givenText } from "../accessWords";
import { useAdmin } from "../useAdmin";
import styles from "./UserAccess.module.css";

export interface AccessListProps {
  user: AuthorizedUser;
  access: UserAccess;
}

const Rows = ({ section, user, access }: AccessListProps & { section: AccessSection }): JSX.Element => {
  const words = accessWords(user.isYou);
  const isLacking = section.kind === "cannot";
  return (
    <>
      {section.groups.map(({ name, permissions }) => (
        <div key={name}>
          <GroupHead as="div">{name}</GroupHead>
          <PermissionRows
            permissions={permissions}
            isLacking={isLacking}
            noteOf={isLacking ? () => words.cannot : (one) => givenText(words, access, one)}
          />
        </div>
      ))}
    </>
  );
};

// What it says under its title: why they lack it, or that there is nothing in it.
const noteOf = ({ kind, count }: AccessSection, { isYou }: AuthorizedUser): string | null => {
  const words = accessWords(isYou);
  if (kind === "can") return count ? null : words.nothing;
  return count ? words.lacking : words.everything;
};

const Section = ({ section, user, access }: AccessListProps & { section: AccessSection }): JSX.Element => {
  const title = accessWords(user.isYou)[section.kind];
  const note = noteOf(section, user);
  return (
    <section class={styles.section} aria-label={title}>
      <h3 class={styles.sectionTitle}>
        {title}
        <Pill tone={section.kind === "can" ? "brand" : "neutral"}>{section.count}</Pill>
      </h3>
      {note && <p class={styles.note}>{note}</p>}
      <Rows section={section} user={user} access={access} />
    </section>
  );
};

const NotFound = (): JSX.Element => {
  const { query, filter } = useAdmin().userAccess;
  const showAll = (): void => {
    query.value = "";
    filter.value = "all";
  };
  return (
    <Empty icon="search" title={`Nada con «${query.value.trim()}»`}>
      <LinkButton onClick={showAll}>Ver todos</LinkButton>
    </Empty>
  );
};

// «Puede» and «No puede», each by screen as in Roles.
export const AccessList = ({ user, access }: AccessListProps): JSX.Element => {
  const { filter, query } = useAdmin().userAccess;
  const isSearching = query.value.trim() !== "";
  const sections = accessSections(access, { filter: filter.value, query: query.value }).filter(
    ({ count }) => count > 0 || !isSearching,
  );
  if (!sections.length) return <NotFound />;
  return (
    <>
      {sections.map((section) => (
        <Section key={section.kind} section={section} user={user} access={access} />
      ))}
    </>
  );
};
