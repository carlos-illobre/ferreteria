// CU-04 CU-05 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-04 RF-LP-05 RF-LP-06 RF-LP-07 RF-LP-08 RF-LP-10 RF-LP-16
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { useViewport } from "@lib/ui/index";
import { getListsData } from "./api";
import { createLists } from "./createLists";
import { ListsContext, type ListsStore } from "./ListsContext";
import { listsActions } from "./listsActions";
import { ImportDialog } from "./components/ImportDialog";
import { ListsDesktop } from "./components/ListsDesktop";
import { ListsPhone } from "./components/ListsPhone";

// Planillas: upload a supplier's new list and see what changed.
export const ListsScreen = (): JSX.Element | null => {
  const [lists, setLists] = useState<ListsStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  const navigate = useNavigate();
  useEffect(() => {
    void getListsData().then((data) => {
      const store = createLists(data);
      setLists({ ...store, ...listsActions(store, () => navigate("/anomalies")) });
    });
  }, []);
  if (!lists) return null;
  return (
    <ListsContext.Provider value={lists}>
      {isPhone ? <ListsPhone /> : <ListsDesktop />}
      {lists.isImportShown.value && <ImportDialog />}
    </ListsContext.Provider>
  );
};
