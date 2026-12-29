// ADR-0060: whether this page has selling without internet: only in a build with it (VITE_OFFLINE), none published until its security
// audit (S13), and never in the sample phone of the computer's Ingreso, which shares this device's database (CU-01).
import { isTopPage } from "@lib/frame/isTopPage";

export const hasOffline = (): boolean => import.meta.env.VITE_OFFLINE === "1" && isTopPage();
