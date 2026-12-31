// RF-EM-04: the picture as big as fits in its place, and where in it a finger is. Everything drawn is in the picture's own dots: the size of
// the window, its zoom, the screen's dots and turning the phone change nothing of it.
import type { PictureSpot } from "./drawing";

export interface PictureSize {
  width: number;
  height: number;
}
export interface PictureFit {
  // Times its own size.
  scale: number;
  left: number;
  top: number;
}

// How thick a line is: by the picture and, seen small on a phone, as much as is seen well there.
const linesPerSide = 240;
const leastSeen = 3.6;

const within = (value: number, most: number): number => Math.min(most, Math.max(0, value));

export const pictureFit = {
  in: (box: PictureSize, picture: PictureSize): PictureFit => {
    const scale = Math.min(box.width / picture.width, box.height / picture.height);
    return {
      scale,
      left: (box.width - picture.width * scale) / 2,
      top: (box.height - picture.height * scale) / 2,
    };
  },
  // Beside the picture, its edge.
  spotAt: (place: PictureSpot, { scale, left, top }: PictureFit, picture: PictureSize): PictureSpot => ({
    x: within((place.x - left) / scale, picture.width),
    y: within((place.y - top) / scale, picture.height),
  }),
  penSize: ({ scale }: PictureFit, { width, height }: PictureSize): number =>
    Math.max(Math.max(width, height) / linesPerSide, leastSeen / scale),
};
