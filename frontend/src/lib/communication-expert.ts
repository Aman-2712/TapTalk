import { db } from "@/lib/db";

export const BASIC_VOCABULARY = [
  { id: "i", label: "I", words: ["I"] },
  { id: "you", label: "You", words: ["You"] },
  { id: "need", label: "Need", words: ["need"] },
  { id: "want", label: "Want", words: ["want"] },
  { id: "water", label: "Water", words: ["water"] },
  { id: "food", label: "Food", words: ["food"] },
  { id: "help", label: "Help", words: ["help"] },
  { id: "pain", label: "Pain", words: ["pain"] },
  { id: "medicine", label: "Medicine", words: ["medicine"] },
];

export function constructSentence(selectedLabels: string[]) {
  const words = selectedLabels.flatMap((label) => {
    const known = BASIC_VOCABULARY.find((item) => item.label.toLowerCase() === label.toLowerCase());
    return known?.words ?? [label];
  });
  if (!words.length) return "";
  const sentence = words.join(" ").replace(/\s+/g, " ").trim();
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + ".";
}

export async function savePhrase(text: string, language: string) {
  const id = `phrase-${Date.now()}`;
  await db.savedPhrases.put({ id, text, language, usageCount: 0 });
  return id;
}
