// RF-SC-18 (ADR-0060 §5): the device's word on the time, only between what the server knows.
import { expect, it } from "vitest";
import { boundedTime } from "./boundedTime";
import { later, start } from "./offlineFixtures";

const key = { created_at: start.toISOString(), last_done_at: null };
const said = (minutes: number, isSure = true) => {
  const time = later(minutes).toISOString();
  return { time, isSure, clock: time };
};

it("is the device's when it is possible; exact only if the device was sure", () => {
  expect(boundedTime(said(30), key, later(60))).toEqual({ doneAt: later(30), isExact: true });
  expect(boundedTime(said(30, false), key, later(60))).toEqual({ doneAt: later(30), isExact: false });
});

it("never before its key was given (another day, a cash already closed) nor after it arrived", () => {
  expect(boundedTime(said(-600), key, later(60))).toEqual({ doneAt: start, isExact: false });
  expect(boundedTime(said(600), key, later(60))).toEqual({ doneAt: later(60), isExact: false });
});

it("never before the one recorded before it", () => {
  const after = { ...key, last_done_at: later(40).toISOString() };
  expect(boundedTime(said(30), after, later(60))).toEqual({ doneAt: later(40), isExact: false });
});

it("moved by a moment, it is still exact: the clocks were compared over a network", () => {
  expect(boundedTime(said(61), key, later(60))).toEqual({ doneAt: later(60), isExact: true });
  expect(boundedTime(said(62), key, later(60))).toEqual({ doneAt: later(60), isExact: false });
});

it("without the device's word, when it arrived", () => {
  expect(boundedTime(null, key, later(60))).toEqual({ doneAt: later(60), isExact: false });
});

it("OQ-1: what was written with the server's clock ahead is no limit: never later than now", () => {
  const ahead = later(365 * 24 * 60).toISOString();
  expect(boundedTime(said(30), { ...key, created_at: ahead }, later(40)).doneAt).toEqual(later(30));
  expect(boundedTime(said(30), { ...key, last_done_at: ahead }, later(40)).doneAt).toEqual(later(30));
  expect(boundedTime(said(30), key, later(-60))).toEqual({ doneAt: later(-60), isExact: false });
});
