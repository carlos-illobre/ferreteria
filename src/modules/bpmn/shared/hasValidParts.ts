// Each element of a model on its own (ADR-0051 §6, RNF-30): ids the module keeps and none repeated; names up to 200
// letters and annotations up to 1000, without characters XML forbids; coordinates within a million of 0 and sizes
// from 0 to a million (S6 SRV-4: past that, sums of sizes stop being numbers and the drawing cannot be read again);
// a participant with lanes wider than its name band, so no lane is drawn with a width below 0.
import { annotationTextMax, elementNameMax } from "./diagramSchemas";
import { forbiddenCharacters } from "./forbiddenCharacters";
import { isValidId } from "./isValidId";
import { laneBandWidth } from "./laneBounds";
import { modelIds } from "./modelIds";
import type { BpmnModel, Bounds, Point } from "./types";

const fits = (text: string, max: number): boolean => text.length <= max && !forbiddenCharacters.test(text);

const textsFit = (model: BpmnModel): boolean =>
  [
    ...model.nodes.map(({ name }) => name),
    ...model.flows.map(({ name }) => name),
    ...model.participants.flatMap(({ name, lanes }) => [name, ...lanes.map((lane) => lane.name)]),
  ].every((name) => fits(name, elementNameMax)) &&
  model.annotations.every(({ text }) => fits(text, annotationTextMax));

export const coordinateMax = 1_000_000;

const isCoordinate = (value: number): boolean => Math.abs(value) <= coordinateMax;
const isPoint = ({ x, y }: Point): boolean => isCoordinate(x) && isCoordinate(y);
const isSize = (size: number): boolean => size >= 0 && size <= coordinateMax;
const isBounds = (bounds: Bounds | null): boolean =>
  bounds === null || (isPoint(bounds) && isSize(bounds.width) && isSize(bounds.height));

const geometryFits = (model: BpmnModel): boolean =>
  [...model.nodes, ...model.flows].every(({ label }) => isBounds(label)) &&
  [...model.nodes, ...model.participants, ...model.annotations].every(({ bounds }) => isBounds(bounds)) &&
  model.participants.every(
    ({ lanes, bounds }) =>
      lanes.every(({ height }) => isSize(height)) && (lanes.length === 0 || bounds.width > laneBandWidth),
  ) &&
  [...model.flows, ...model.associations].every(({ waypoints }) => waypoints.every(isPoint));

export const hasValidParts = (model: BpmnModel): boolean => {
  const ids = modelIds(model);
  return ids.every(isValidId) && new Set(ids).size === ids.length && textsFit(model) && geometryFits(model);
};
