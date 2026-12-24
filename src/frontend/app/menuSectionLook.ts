// How a section of the app menu looks (ADR-0009): its name, icon and key, its badge, and whether it goes in «Más».
export interface MenuSectionLook {
  id: string;
  name: string;
  short?: string;
  icon: string;
  key: string;
  count?: number | undefined;
  isMore?: boolean;
}
