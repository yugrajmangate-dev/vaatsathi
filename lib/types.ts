export type Lang = "mr" | "hi" | "en";
export const LANGS: Lang[] = ["mr", "hi", "en"];
export type Mode = "walk" | "bus" | "auto" | "none";

export interface Station {
  id: string;
  order: number;
  name_en: string;
  name_mr: string;
  name_hi: string;
  lat: number;
  lng: number;
  isOpen: boolean;
  openedOn?: string | null;
  interchange: string[];
  notes: string[];
}

export interface MediaPart {
  mimeType: string;
  data: string; // base64, no data: prefix
}

export interface AskRequest {
  stationId: string;
  uiLang: Lang;
  text?: string;
  image?: MediaPart;
  audio?: MediaPart;
}

export interface AskResponse {
  detectedLang: Lang;
  transcript: string;
  signReading: string;
  answer: string;
  nextStep: string;
  needsLastMile: boolean;
  destination: string;
  suggestedMode: Mode;
  lastMileTip: string;
  confidence: "high" | "medium" | "low";
  /** Client-only: labelled practice sample, not from Gemini. */
  practice?: boolean;
}

export interface ApiError {
  error: string;
  retryable: boolean;
}

export function isLang(v: unknown): v is Lang {
  return v === "mr" || v === "hi" || v === "en";
}
