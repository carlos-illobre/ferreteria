// Tables of Administración (RF-CF-16, ADR-0049 §4): the public settings, as text.
import type { PublicSettingId } from "@shared/admin/publicSettings";

export interface AdminTables {
  // One row per public setting once it has a value: copied once from env at start, then written from
  // Administración. "" is one taken out on purpose.
  public_setting: {
    id: PublicSettingId;
    value: string;
    updated_at: string;
  };
}
