import type { LanguageCode, SpeechSettings } from "@/types/aac";

const LANG_LOCALE_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  te: "te-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  es: "es-ES",
};

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  text: string,
  settings: SpeechSettings,
  language: LanguageCode,
  onEnd?: () => void
): void {
  if (!isSpeechSupported() || !text.trim()) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const locale = LANG_LOCALE_MAP[language];
  utterance.lang = locale;
  utterance.rate = settings.rate;
  utterance.pitch = settings.pitch;
  utterance.volume = settings.volume;

  const voices = window.speechSynthesis.getVoices();
  if (settings.voiceURI) {
    const selected = voices.find((v) => v.voiceURI === settings.voiceURI);
    if (selected) utterance.voice = selected;
  } else {
    const match =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(language));
    if (match) utterance.voice = match;
  }

  if (onEnd) utterance.onend = onEnd;
  window.speechSynthesis.speak(utterance);
}
