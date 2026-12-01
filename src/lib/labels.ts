// Nederlandse labels voor enum-achtige waarden die als string in de
// database staan. Code gebruikt de Engelse sleutels, de UI toont deze.

export const DEAL_STAGES = ["LEAD", "QUOTE", "ACTIVE", "WON", "LOST"] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

export const DEAL_STAGE_LABEL: Record<DealStage, string> = {
  LEAD: "Lead",
  QUOTE: "Offerte",
  ACTIVE: "Lopend",
  WON: "Afgerond",
  LOST: "Verloren",
};

export const DEAL_STAGE_ORDER: DealStage[] = [
  "LEAD",
  "QUOTE",
  "ACTIVE",
  "WON",
  "LOST",
];

export const ACTIVITY_KINDS = [
  "CALL",
  "PHONE",
  "EMAIL",
  "MEETING",
  "OTHER",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_KIND_LABEL: Record<ActivityKind, string> = {
  CALL: "Gesprek",
  PHONE: "Telefoon",
  EMAIL: "E-mail",
  MEETING: "Afspraak",
  OTHER: "Overig",
};
