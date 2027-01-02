// RF-EM-02: the report's captures, starting with the screen's (when it could be drawn); one the user adds is
// shrunk to WebP like any image sent (ADR-0026 §1) and named «Imagen n» («Foto n» on the phone). RF-EM-04: one that is marked
// keeps its image without marks and its drawing, to go on with it. The addresses the previews use are freed when the dialog closes.
import { useEffect, useRef, useState } from "preact/hooks";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import { type Drawing, drawings } from "@modules/ui-kit/client/ui/MarkPicture/drawing";
import type { DraftShot } from "./ReportShots";

export interface ReportShotsState {
  shots: DraftShot[];
  add: (image: File) => void;
  remove: (shot: DraftShot) => void;
  // image: with the drawing in it.
  mark: (shot: DraftShot, image: Blob, drawing: Drawing) => void;
}

export const useReportShots = (
  screen: Pick<DraftShot, "name" | "image"> | null,
  isPhone: boolean,
): ReportShotsState => {
  const urls = useRef<string[]>([]);
  const added = useRef(0);
  const urlOf = (image: Blob): string => {
    const url = URL.createObjectURL(image);
    urls.current.push(url);
    return url;
  };
  const shotOf = (name: string, image: Blob): DraftShot => {
    const url = urlOf(image);
    return { id: url, name, image, url, unmarked: image, drawing: drawings.empty };
  };
  const [shots, setShots] = useState(() => (screen ? [shotOf(screen.name, screen.image)] : []));
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  const add = async (file: File): Promise<void> => {
    const shot = shotOf(
      `${isPhone ? "Foto" : "Imagen"} ${(added.current += 1)}`,
      await shrinkImage(file, imageSizes.screenshot),
    );
    setShots((now) => [...now, shot]);
  };
  return {
    shots,
    add: (image) => void add(image),
    remove: (shot) => setShots((now) => now.filter((each) => each !== shot)),
    mark: (shot, image, drawing) => {
      const marked = { ...shot, image, drawing, url: urlOf(image) };
      setShots((now) => now.map((each) => (each === shot ? marked : each)));
    },
  };
};
