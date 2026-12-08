"use client";

import { useMemo, useSyncExternalStore } from "react";
import { mediaKey, validMediaId, type MediaRef } from "./films";

const listKey = "milocinema:list";
const changeEvent = "milocinema:viewer";

function read(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function update(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(changeEvent));
    return true;
  } catch {
    return false;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function savedEntries(raw: string): MediaRef[] {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const entries = new Map<string, MediaRef>();
  for (const entry of data as unknown[]) {
    const id = entry && typeof entry === "object" && "id" in entry ? entry.id : entry;
    if (typeof id !== "number" || !validMediaId(String(id))) continue;
    const type = entry && typeof entry === "object" && "mediaType" in entry ? entry.mediaType : "movie";
    if (type !== "movie" && type !== "tv") continue;
    const ref = { id, mediaType: type } satisfies MediaRef;
    entries.set(mediaKey(ref), ref);
  }
  return [...entries.values()];
}

export function useSavedTitles() {
  const raw = useSyncExternalStore(subscribe, () => read(listKey, "[]"), () => "[]");
  return useMemo(() => savedEntries(raw), [raw]);
}

export function toggleTitle(title: MediaRef) {
  const entries = savedEntries(read(listKey, "[]"));
  const key = mediaKey(title);
  return update(listKey, entries.some(entry => mediaKey(entry) === key)
    ? entries.filter(entry => mediaKey(entry) !== key)
    : [{ id: title.id, mediaType: title.mediaType }, ...entries]);
}

export function removeTitle(title: MediaRef) {
  const key = mediaKey(title);
  return update(listKey, savedEntries(read(listKey, "[]")).filter(entry => mediaKey(entry) !== key));
}
