// Tests only (ADR-0046): a notebook page being read, told stage by stage; its test mocks ./mocks/api.
import { vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { customers } from "@domain/mocks/customers";
import type { ReadingStage } from "@shared/reading/types";
import type { NotebookLine, ReadNotebook } from "@shared/sales/types";
import { notebookPage } from "./mocks/notebookPage";
import * as api from "./api";
import { createPaper, type Paper } from "./createPaper";
import { setLine } from "./paperActions";
import { readPhoto } from "./paperReading";

export const [brush, cable, sandpaper] = notebookPage.lines as [NotebookLine, NotebookLine, NotebookLine];
const photo = new Blob(["page"], { type: "image/webp" });

interface Reading {
  tell: (stage: ReadingStage<NotebookLine>) => void;
  see: (...lines: NotebookLine[]) => void;
  ends: (page?: Partial<ReadNotebook>) => Promise<void>;
  breaks: () => Promise<void>;
}

// One under way, on the sheet; without a photo, «Reintentar».
export const reads = (paper: Paper, file: Blob | null = photo): Reading => {
  const listening: Reading["tell"][] = [];
  const settle: [(page: ReadNotebook) => void, (error: Error) => void][] = [];
  const answer = new Promise<ReadNotebook>((resolve, reject) => void settle.push([resolve, reject]));
  vi.mocked(api.readNotebookPage).mockImplementationOnce((_, onStage) => {
    listening.push(onStage);
    return answer;
  });
  const done = readPhoto(paper, customers, file ?? undefined);
  const tell: Reading["tell"] = (stage) => listening.forEach((hear) => hear(stage));
  let count = 0;
  return {
    tell,
    see: (...lines) => lines.forEach((element) => tell({ stage: "element", element, count: (count += 1) })),
    ends: (page = {}) => (
      settle.forEach(([resolve]) => resolve({ ...notebookPage, readingId: "r1", ...page })),
      done
    ),
    breaks: () => (settle.forEach(([, reject]) => reject(httpFailure("saveFailed"))), done),
  };
};
export const again = (paper: Paper): Reading => reads(paper, null);

export const products = (paper: Paper): string[] =>
  paper.sales.value.map(({ lines: [first] }) => String(first?.product));
export const idsOf = (paper: Paper): number[] => paper.sales.value.map(({ id }) => id);
export const idsAt = (paper: Paper, at: number): [number, number] => {
  const sale = paper.sales.value[at] as Paper["sales"]["value"][number];
  return [sale.id, sale.lines[0]?.id as number];
};
export const withTyped = (): Paper => {
  const paper = createPaper("2026-12-09");
  setLine(paper, idsAt(paper, 0), { product: "Llave", quantity: "2" });
  return paper;
};
export const names = [brush, cable, sandpaper].map(({ product }) => product);
