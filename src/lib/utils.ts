import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { LanguageCode, LocalizedText } from "@/types/aac";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLocalizedText(
  text: LocalizedText | undefined,
  language: LanguageCode
): string {
  if (!text) return "";
  return text[language] || text.en;
}
