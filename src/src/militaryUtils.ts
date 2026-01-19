// src/militaryUtils.ts

export type MilitaryType =
  | "barracks"
  | "naval_base"
  | "airfield"
  | "training_area"
  | "bunker"
  | "range"
  | "danger_area";

export const MILITARY_TYPES: MilitaryType[] = [
  "barracks",
  "naval_base",
  "airfield",
  "training_area",
  "bunker",
  "range",
  "danger_area",
];

export const MILITARY_LABELS: Record<MilitaryType, string> = {
  barracks: "Koszary",
  naval_base: "Baza morska",
  airfield: "Lotnisko",
  training_area: "Poligon",
  bunker: "Bunkier",
  range: "Strzelnica",
  danger_area: "Strefa niebezp.",
};
