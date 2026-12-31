// RF-GE-19, RF-US-22: refuses (403) a photo of a screen the user may not use, though they may of another one.
import type { Context } from "hono";
import { accessSetup } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { purposePermissions } from "@backend/app/photoPermissions";
import { requirePermission } from "@modules/access/server/requirePermission";
import type { PhotoPurpose } from "@shared/phonePhoto/types";

export const mustTakePhoto = (
  { var: { session, permissions } }: Context<AppEnv>,
  purpose: PhotoPurpose,
): void =>
  requirePermission(accessSetup, { userId: session.userId, permissions }, purposePermissions[purpose]);
