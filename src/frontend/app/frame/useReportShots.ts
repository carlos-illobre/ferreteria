import { useEffect, useRef, useState } from "preact/hooks";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { DraftShot } from "./ReportShots";

export interface ReportShotsState {
  shots: DraftShot[];
  add: (image: File) => void;
  remove: (shot: DraftShot) => void;
}

// RF-EM-02: the report's captures, starting with the screen's (when it could be drawn); one the user adds is
// shrunk to WebP like any image sent (ADR-0026 §1) and named «Imagen n» («Foto n» on the phone). The
// addresses the previews use are freed when the dialog closes.
export const useReportShots = (screen: Omit<DraftShot, "url"> | null, isPhone: boolean): ReportShotsState => {
  const urls = useRef<string[]>([]);
  const added = useRef(0);
  const shotOf = (name: string, image: Blob): DraftShot => {
    const url = URL.createObjectURL(image);
    urls.current.push(url);
    return { name, image, url };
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
  };
};
