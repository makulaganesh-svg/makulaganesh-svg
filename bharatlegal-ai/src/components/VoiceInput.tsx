"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { VOICE_LANGUAGES } from "@/lib/voiceLanguages";

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: Event) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export default function VoiceInput({
  onTranscript,
  autoStart = false,
}: {
  onTranscript: (text: string) => void;
  autoStart?: boolean;
}) {
  // useSyncExternalStore reads the (unchanging) browser capability without
  // causing a server/client hydration mismatch: the server snapshot is
  // always "unsupported", and React reconciles to the real client snapshot
  // right after hydration.
  const supported = useSyncExternalStore(
    () => () => {},
    () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition),
    () => false
  );
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    if (autoStart && supported) start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, supported]);

  function start() {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) text += e.results[i][0].transcript + " ";
      }
      if (text.trim()) onTranscript(text.trim());
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  function stop() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  if (!supported) {
    return (
      <p className="text-xs text-muted">
        Voice input isn&apos;t supported in this browser. Try Chrome or Edge, or simply type your
        description below.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        disabled={listening}
        className="rounded-md border border-border px-2 py-1.5 text-sm"
      >
        {VOICE_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={listening ? stop : start}
        className={`rounded-md px-4 py-1.5 text-sm font-medium ${
          listening ? "bg-emergency text-white" : "btn-gold"
        }`}
      >
        {listening ? "● Stop recording" : "🎙 Speak"}
      </button>
      {listening && <span className="text-xs text-muted animate-pulse">Listening…</span>}
    </div>
  );
}
