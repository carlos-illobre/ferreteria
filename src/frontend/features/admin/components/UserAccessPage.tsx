// CU-19 RF-US-38
import type { JSX } from "preact";
import { Page } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import { accessWords } from "../accessWords";
import { useAdmin } from "../useAdmin";
import { AccessList } from "./AccessList";
import { AccessTop } from "./AccessTop";

const Opened = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const access = useAdmin().userAccess.access.value;
  return (
    <Page
      title={accessWords(user.isYou).title}
      back="Usuarios"
      isStaggered
      onClose={useAdmin().userAccess.close}
    >
      <AccessTop user={user} access={access} />
      {access && <AccessList user={user} access={access} />}
    </Page>
  );
};

// The phone: the chosen person, in a page pushed from the side.
export const UserAccessPage = (): JSX.Element | null => {
  const user = useAdmin().userAccess.opened.value;
  return user && <Opened user={user} />;
};
