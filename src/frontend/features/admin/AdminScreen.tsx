// CU-02 RF-CF-02 RF-CF-03 RF-CF-04 RF-US-01
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { accessActions } from "./accessActions";
import { AdminContext, type AdminStore } from "./AdminContext";
import { getAdminData } from "./api";
import { AdminDesktop } from "./components/AdminDesktop";
import { AdminPhone } from "./components/AdminPhone";
import { createAdmin } from "./createAdmin";
import { paramActions } from "./paramActions";

// Administración: every number the app works with, for everyone, and who may sign in.
export const AdminScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const [store, setStore] = useState<AdminStore | null>(null);
  useEffect(() => {
    void getAdminData().then((data) => {
      const admin = createAdmin(data);
      setStore({ ...admin, ...paramActions(admin), ...accessActions(admin) });
    });
  }, []);
  if (!store) return null;
  return (
    <AdminContext.Provider value={store}>{isPhone ? <AdminPhone /> : <AdminDesktop />}</AdminContext.Provider>
  );
};
