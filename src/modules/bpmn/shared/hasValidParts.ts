// Each element of a model on its own (ADR-0051 §6, RNF-30): ids the module keeps and none repeated; names up to 200
// letters and annotations up to 1000, without characters XML forbids; finite coordinates and sizes not below 0.
import { annotationTextMax, elementNameMax } from "./diagramSchemas";
import { forbiddenCharacters } from "./forbiddenCharacters";
import { isValidId } from "./isValidId";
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

const isPoint = ({ x, y }: Point): boolean => Number.isFinite(x) && Number.isFinite(y);
const isSize = (size: number): boolean => Number.isFinite(size) && size >= 0;
const isBounds = (bounds: Bounds | null): boolean =>
  bounds === null || (isPoint(bounds) && isSize(bounds.width) && isSize(bounds.height));

const geometryFits = (model: BpmnModel): boolean =>
  [...model.nodes, ...model.flows].every(({ label }) => isBounds(label)) &&
  [...model.nodes, ...model.participants, ...model.annotations].every(({ bounds }) => isBounds(bounds)) &&
  model.participants.every(({ lanes }) => lanes.every(({ height }) => isSize(height))) &&
  [...model.flows, ...model.associations].every(({ waypoints }) => waypoints.every(isPoint));

export const hasValidParts = (model: BpmnModel): boolean => {
  const ids = modelIds(model);
  return ids.every(isValidId) && new Set(ids).size === ids.length && textsFit(model) && geometryFits(model);
};
