// CU-02, CU-01, RF-GE-13, RF-GE-14: a tab of Administración of this area: its store, the question before leaving with
// something not saved, and what is not valid, for «Guardar cambios» to say it.
import type { ComponentChildren, JSX } from "preact";
import { useUnsaved } from "@lib/router/useUnsaved";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { FormCheck } from "@modules/ui-kit/client/ui/index";
import { AdminContext } from "../AdminContext";
import { adminProblems } from "../adminProblems";
import { unsavedCount } from "../unsavedCount";
import { loadAdmin } from "../loadAdmin";

export const AdminTab = ({ children }: { children: ComponentChildren }): JSX.Element | null => {
  const store = useLoaded(loadAdmin);
  useUnsaved(() => Boolean(store && unsavedCount(store)));
  if (!store) return null;
  return (
    <AdminContext.Provider value={store}>
      <FormCheck problems={adminProblems(store)}>{children}</FormCheck>
    </AdminContext.Provider>
  );
};
