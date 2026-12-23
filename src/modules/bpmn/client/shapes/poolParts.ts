// A participant and its lanes (RF-PN-02, RF-PN-03): a box with its name band at the left and its name turned up; each
// lane a box right of the band, its name turned up along its left side. lanes: one list of parts per lane.
import { laneBandWidth, laneBounds } from "../../shared/laneBounds";
import type { Bounds, Participant } from "../../shared/types";
import { clippedLines } from "../clippedLines";
import { labelLayout } from "../labelLayout";
import { textMetrics } from "../textMetrics";
import type { SvgPart } from "./svgPart";
import { textParts } from "./textParts";

const { letterWidth, lineHeight } = textMetrics;
const padding = 6;

// Up to two lines of name, as long as the band is tall, turned up and centred in the band; turned, the lines stack
// to the right.
const bandName = (name: string, band: Bounds): SvgPart[] => {
  const letters = Math.max(1, Math.floor((band.height - 2 * padding) / letterWidth));
  const lines = clippedLines(labelLayout(name, letters), 2, letters);
  const x = band.x + laneBandWidth / 2 - ((lines.length - 1) * lineHeight) / 2;
  return textParts(lines, { x, y: band.y + band.height / 2, rotate: -90 });
};

const pool = (participant: Participant): SvgPart[] => {
  const { bounds } = participant;
  const band = { ...bounds, width: laneBandWidth };
  return [
    { tag: "rect", part: "bpmnPool", attrs: { ...bounds } },
    { tag: "rect", part: "bpmnPoolBand", attrs: { ...band } },
    ...bandName(participant.name, band),
  ];
};

const lanes = (participant: Participant): SvgPart[][] =>
  laneBounds(participant).map(({ bounds, name }) => [
    { tag: "rect", part: "bpmnLane", attrs: { ...bounds } },
    ...bandName(name, { ...bounds, width: laneBandWidth }),
  ]);

export const poolParts = { pool, lanes };
