// CU-04 CU-05 RF-LP-01 RF-LP-02 RF-LP-03 RF-LP-04 RF-LP-05 RF-LP-06 RF-LP-07 RF-LP-08 RF-LP-10 RF-LP-16
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getListsData, listenListsChanged } from "./api";
import { createLists } from "./createLists";
import { ListsContext, type ListsStore } from "./ListsContext";
import { listsActions } from "./listsActions";
import { ImportDialog } from "./components/ImportDialog";
import { ListsDesktop } from "./components/ListsDesktop";
import { ListsPhone } from "./components/ListsPhone";

const loadLists = async (openAnomalies: () => void): Promise<ListsStore> => {
  const store = createLists(await getListsData());
  return { ...store, ...listsActions(store, openAnomalies) };
};

// Planillas: upload a supplier's new list and see what changed.
export const ListsScreen = (): JSX.Element | null => {
  const navigate = useNavigate();
  const lists = useLoaded(() => loadLists(() => navigate("/anomalies")));
  useEffect(() => lists && listenListsChanged(lists.refresh), [lists]);
  const isPhone = useViewport().isPhone.value;
  if (!lists) return null;
  return (
    <ListsContext.Provider value={lists}>
      {isPhone ? <ListsPhone /> : <ListsDesktop />}
      {lists.isImportShown.value && <ImportDialog />}
    </ListsContext.Provider>
  );
};
