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

export const MEETING_FORMS = ["ONLINE", "ONSITE_CLIENT", "ONSITE_OWN", "PHONE"] as const;
export type MeetingForm = (typeof MEETING_FORMS)[number];

export const MEETING_FORM_LABEL: Record<MeetingForm, string> = {
  ONLINE: "Online",
  ONSITE_CLIENT: "Fysiek bij de klant",
  ONSITE_OWN: "Fysiek op eigen kantoor",
  PHONE: "Telefonisch",
};

export const MEETING_PLATFORMS = ["TEAMS", "ZOOM", "MEET", "OTHER"] as const;
export type MeetingPlatform = (typeof MEETING_PLATFORMS)[number];

export const MEETING_PLATFORM_LABEL: Record<MeetingPlatform, string> = {
  TEAMS: "Teams",
  ZOOM: "Zoom",
  MEET: "Google Meet",
  OTHER: "Overig",
};

export const ASSIGNEES = ["ME", "CLIENT", "CONTACT"] as const;
export type Assignee = (typeof ASSIGNEES)[number];

export const ASSIGNEE_LABEL: Record<Assignee, string> = {
  ME: "Mijzelf",
  CLIENT: "Klant",
  CONTACT: "Contactpersoon",
};
