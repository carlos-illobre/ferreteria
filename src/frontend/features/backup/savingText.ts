// RF-CF-34: what incremental copies would save in each Google Drive, or that they would not, said with the installation's own sizes.
import type { SpaceEstimate } from "@shared/backup/estimateSpace";
import { sizeText } from "@shared/backup/sizeText";

interface Modes {
  full: SpaceEstimate;
  incremental: SpaceEstimate;
}

export const savingText = ({ full, incremental }: Modes): string => {
  const now = full.today - incremental.today;
  const later = full.inAYear - incremental.inAYear;
  if (now <= 0 || later <= 0) return "Con estos números, las incrementales no ahorran lugar.";
  const about = incremental.isGuess ? " Es una cuenta aproximada: todavía no se hizo ninguna." : "";
  return `Con incrementales se ahorran unos ${sizeText(now)} hoy y ${sizeText(later)} en un año.${about}`;
};
