"use client";

import { createContext, useContext } from "react";
import type { ScreenTitle } from "@/lib/films";

export type CatalogActions = {
  openSearch: (trigger?: HTMLElement, query?: string) => void;
  openQuickView: (title: ScreenTitle, trigger: HTMLElement) => void;
};

export const CatalogContext = createContext<CatalogActions | null>(null);

export function useCatalogOverlays() {
  const actions = useContext(CatalogContext);
  if (!actions) throw new Error("Catalog overlays require CatalogOverlays.");
  return actions;
}
