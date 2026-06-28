import type { DrawResult } from "../types";

const HISTORY_KEY = "eat-what-today:history";
const MAX_HISTORY_ITEMS = 20;

export function readHistory(): DrawResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as DrawResult[]) : [];
  } catch {
    return [];
  }
}

export function writeHistory(history: DrawResult[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
}
