"use client";

import { X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { mediaKey, type ScreenTitle } from "@/lib/films";
import { SearchPanel } from "./search-panel";
import { QuickViewPanel } from "./quick-view-panel";
import { CatalogContext, type CatalogActions } from "./catalog-actions";

type Overlay = { type: "search"; query: string } | { type: "quick-view"; title: ScreenTitle };
export function CatalogOverlays({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement>(null);
  const savedScroll = useRef<{ left: number; top: number } | null>(null);
  const closeTimer = useRef<number>(0);
  const reduced = useReducedMotion();
  const open = overlay !== null;

  const show = useCallback((next: Overlay, trigger?: HTMLElement) => {
    window.clearTimeout(closeTimer.current);
    opener.current = trigger ?? null;
    savedScroll.current = { left: window.scrollX, top: window.scrollY };
    setClosing(false);
    setOverlay(next);
  }, []);

  const actions = useMemo<CatalogActions>(() => ({
    openSearch: (trigger, query = "") => show({ type: "search", query }, trigger),
    openQuickView: (title, trigger) => show({ type: "quick-view", title }, trigger),
  }), [show]);

  useEffect(() => {
    function openLegacySearch() {
      const url = new URL(window.location.href);
      const query = url.searchParams.get("search");
      if (url.pathname !== "/" || query === null) return;
      url.searchParams.delete("search");
      window.history.replaceState(null, "", url);
      actions.openSearch(document.getElementById("catalog-search-trigger") ?? undefined, query);
    }
    openLegacySearch();
    window.addEventListener("popstate", openLegacySearch);
    return () => window.removeEventListener("popstate", openLegacySearch);
  }, [actions, pathname]);

  const finish = useCallback((restoreFocus: boolean) => {
    window.clearTimeout(closeTimer.current);
    if (!restoreFocus) savedScroll.current = null;
    dialog.current?.close();
    if (restoreFocus && opener.current?.isConnected) opener.current.focus({ preventScroll: true });
    setOverlay(null);
    setClosing(false);
  }, []);

  function dismiss() {
    if (closing) return;
    if (reduced) finish(true);
    else {
      setClosing(true);
      closeTimer.current = window.setTimeout(() => finish(true), 170);
    }
  }

  function handleKeys(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      dismiss();
    }
    if (event.key !== "Tab") return;
    const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(
      'button, input, a[href], iframe, [tabindex]',
    )].filter(element => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length > 0);
    if (!controls.length) return;
    const current = controls.findIndex(element => element === document.activeElement);
    const next = current < 0
      ? (event.shiftKey ? controls.length - 1 : 0)
      : (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
    event.preventDefault();
    controls[next].focus();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const element = dialog.current;
    if (!element) return;
    const root = document.documentElement;
    const viewport = window.visualViewport;
    function sizeDialog() {
      if (!viewport || !element) return;
      element.style.setProperty("--visual-height", viewport.height + "px");
      element.style.setProperty("--visual-top", viewport.offsetTop + "px");
    }
    sizeDialog();
    viewport?.addEventListener("resize", sizeDialog);
    viewport?.addEventListener("scroll", sizeDialog);
    root.classList.add("catalog-modal-open");
    element.showModal();
    element.querySelector<HTMLElement>("[data-dialog-focus]")?.focus({ preventScroll: true });
    if (savedScroll.current) window.scrollTo({ ...savedScroll.current, behavior: "instant" });
    return () => {
      element.close();
      root.classList.remove("catalog-modal-open");
      if (savedScroll.current) window.scrollTo({ ...savedScroll.current, behavior: "instant" });
      viewport?.removeEventListener("resize", sizeDialog);
      viewport?.removeEventListener("scroll", sizeDialog);
      window.clearTimeout(closeTimer.current);
    };
  }, [open]);

  const pointerOnBackdrop = useRef(false);
  return <CatalogContext.Provider value={actions}>
    {children}
    {overlay && <dialog ref={dialog} className={`catalog-dialog ${overlay.type}-dialog`} aria-labelledby="catalog-dialog-title"
      data-closing={closing || undefined}
      onKeyDown={handleKeys}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onPointerDown={event => { pointerOnBackdrop.current = event.target === event.currentTarget; }}
      onClick={event => { if (pointerOnBackdrop.current && event.target === event.currentTarget) dismiss(); }}>
      <div className="catalog-dialog-panel">
        <button type="button" className="icon-link catalog-close" aria-label={overlay.type === "search" ? "Close search" : "Close Quick View"}
          data-dialog-focus={overlay.type === "quick-view" ? "" : undefined} onClick={dismiss}><X size={20} /></button>
        {overlay.type === "search"
          ? <SearchPanel initialQuery={overlay.query} closing={closing} navigate={() => finish(false)} />
          : <QuickViewPanel key={mediaKey(overlay.title)} initialTitle={overlay.title} closing={closing} navigate={() => finish(false)} />}
      </div>
    </dialog>}
  </CatalogContext.Provider>;
}
