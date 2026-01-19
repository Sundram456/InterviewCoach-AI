"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type UseTTSResult = {
  isSupported: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  voiceLabel: string | null;
  speak: (overrideText?: string, onEnd?: () => void) => void;
  stop: () => void;
  toggleMute: () => void;
};

function pickBestIndianEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const normalized = voices.map((v) => ({
    voice: v,
    lang: (v.lang || "").toLowerCase(),
    name: (v.name || "").toLowerCase(),
  }));

  const score = (v: { voice: SpeechSynthesisVoice; lang: string; name: string }) => {
    let s = 0;

    // Prefer Indian English locale.
    if (v.lang === "en-in") s += 100;
    if (v.lang.startsWith("en-in")) s += 90;

    // Heuristics for "Indian" voices.
    if (v.name.includes("india") || v.name.includes("indian")) s += 40;

    // Prefer English voices over non-English.
    if (v.lang.startsWith("en-")) s += 20;

    // Common high-quality voices (platform-dependent).
    if (v.name.includes("google")) s += 5;
    if (v.name.includes("microsoft")) s += 3;

    return s;
  };

  normalized.sort((a, b) => score(b) - score(a));
  return normalized[0]?.voice ?? null;
}

export function useTTS(text: string): UseTTSResult {
  // IMPORTANT: don't compute support during render.
  // Server render has no `window`, but the client does; if we branch on it here,
  // server HTML can differ from the first client render and trigger hydration errors.
  const [isSupported, setIsSupported] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const lastSpokenTextRef = useRef<string>("");

  useEffect(() => {
    setIsSupported(typeof window !== "undefined" && "speechSynthesis" in window);
  }, []);

  useEffect(() => {
    if (!isSupported) return;

    const synth = window.speechSynthesis;

    const loadVoices = () => {
      const v = synth.getVoices();
      if (Array.isArray(v) && v.length) setVoices(v);
    };

    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
    };
  }, [isSupported]);

  const selectedVoice = useMemo(() => pickBestIndianEnglishVoice(voices), [voices]);

  const voiceLabel = selectedVoice
    ? `${selectedVoice.name} (${selectedVoice.lang || "unknown"})`
    : null;

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [isSupported]);

  const speak = useCallback(
    (overrideText?: string, onEnd?: () => void) => {
      if (!isSupported) return;
      if (isMuted) return;

      const toSpeak = (overrideText ?? text ?? "").trim();
      if (!toSpeak) return;

      // Avoid repeating the same text on incidental rerenders.
      if (toSpeak === lastSpokenTextRef.current && window.speechSynthesis.speaking) return;

      stop();

      const utterance = new SpeechSynthesisUtterance(toSpeak);
      utteranceRef.current = utterance;
      lastSpokenTextRef.current = toSpeak;

      if (selectedVoice) utterance.voice = selectedVoice;

      // Keep it natural; slight slow-down can help clarity.
      utterance.rate = 1.0; // Slightly faster for flow
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (onEnd) onEnd();
      };
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [isSupported, isMuted, selectedVoice, stop, text]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      const next = !m;
      if (next) stop();
      return next;
    });
  }, [stop]);

  // Auto-speak when the text changes (e.g., when the interview starts).
  useEffect(() => {
    if (!isSupported) return;
    if (!text?.trim()) return;
    if (isMuted) return;

    // If voices haven't loaded yet, wait; this avoids picking a worse default.
    if (!selectedVoice && voices.length === 0) return;

    speak(text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, isSupported, isMuted, selectedVoice, voices.length]);

  // Cleanup on unmount.
  useEffect(() => stop, [stop]);

  return {
    isSupported,
    isSpeaking,
    isMuted,
    voiceLabel,
    speak,
    stop,
    toggleMute,
  };
}
