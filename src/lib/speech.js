import { useCallback, useEffect, useState } from "react";

/**
 * Controlador global de lectura en voz alta.
 *
 * Solo hay una reproducción activa en toda la web. Cada botón se identifica
 * con un `id`: al empezar una lectura se cancela la anterior y los botones
 * que ya no están activos vuelven solos al estado inicial.
 */

let state = { id: null, status: "idle" }; // idle | playing | paused
let token = 0;
let chunks = [];
let chunkIndex = 0;
let options = { lang: "es-ES", rate: 0.95 };
const listeners = new Set();

function getSynth() {
  return typeof window !== "undefined" ? window.speechSynthesis : null;
}

function emit() {
  for (const listener of listeners) listener(state);
}

function setState(next) {
  state = next;
  emit();
}

// Quita marcas de Markdown y anotaciones que no deben leerse en voz alta.
export function cleanTextForSpeech(text) {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, " ")
    .replace(/\*\*|__/g, "")
    .replace(/[*_]/g, "")
    .replace(/\|/g, ", ")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, " ")
    .trim();
}

function splitForSpeech(text, maxLength = 220) {
  const clean = cleanTextForSpeech(text);
  if (!clean) return [];
  if (clean.length <= maxLength) return [clean];

  const chunks = [];
  const sentences = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
  let buffer = "";

  const flush = () => {
    if (buffer.trim()) chunks.push(buffer.trim());
    buffer = "";
  };

  for (const raw of sentences) {
    let sentence = raw.trim();
    if (!sentence) continue;
    while (sentence.length > maxLength) {
      if (buffer) flush();
      chunks.push(sentence.slice(0, maxLength).trim());
      sentence = sentence.slice(maxLength).trim();
    }
    if (!sentence) continue;
    if ((buffer + " " + sentence).trim().length > maxLength) flush();
    buffer = `${buffer} ${sentence}`.trim();
  }
  flush();
  return chunks;
}

function speakNext(myToken) {
  if (myToken !== token) return;
  const synth = getSynth();
  if (!synth) return;
  if (chunkIndex >= chunks.length) {
    setState({ id: null, status: "idle" });
    return;
  }

  const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex++]);
  utterance.lang = options.lang;
  utterance.rate = options.rate;
  utterance.onend = () => {
    if (myToken === token) speakNext(myToken);
  };
  utterance.onerror = (event) => {
    if (myToken !== token) return;
    if (event?.error === "interrupted" || event?.error === "canceled") return;
    speakNext(myToken);
  };
  synth.speak(utterance);
}

function stopSpeech(id) {
  if (state.id !== id) return;
  token += 1;
  chunks = [];
  chunkIndex = 0;
  getSynth()?.cancel();
  setState({ id: null, status: "idle" });
}

function toggleSpeech(id, text, opts = {}) {
  const synth = getSynth();
  if (!synth) return;

  if (state.id === id) {
    if (state.status === "playing" && synth.speaking && !synth.paused) {
      synth.pause();
      setState({ id, status: "paused" });
      return;
    }
    if (state.status === "paused") {
      synth.resume();
      setState({ id, status: "playing" });
      return;
    }
  }

  const nextChunks = splitForSpeech(text);
  if (!nextChunks.length) return;

  synth.cancel();
  token += 1;
  chunks = nextChunks;
  chunkIndex = 0;
  options = { lang: "es-ES", rate: 0.95, ...opts };
  setState({ id, status: "playing" });
  speakNext(token);
}

// Estado global de la lectura (solo observa; no cancela nada al desmontar).
export function useSpeechState() {
  const [current, setCurrent] = useState(state);
  useEffect(() => {
    const listener = (next) => setCurrent(next);
    listeners.add(listener);
    listener(state);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return current;
}

export function useSpeech(id) {
  const [status, setStatus] = useState(state.id === id ? state.status : "idle");

  useEffect(() => {
    const listener = (next) => setStatus(next.id === id ? next.status : "idle");
    listeners.add(listener);
    listener(state);
    return () => {
      listeners.delete(listener);
      stopSpeech(id);
    };
  }, [id]);

  const toggle = useCallback((text, opts) => toggleSpeech(id, text, opts), [id]);
  return { status, toggle };
}
