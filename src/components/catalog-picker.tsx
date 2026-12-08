"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

type Option = { value: string; label: string };

export function CatalogPicker({ label, options, value, onChange, searchLabel }: {
  label: string; options: Option[]; value: string; onChange: (value: string) => void; searchLabel?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const activeOption = useRef<HTMLLIElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const selected = options.find(option => option.value === value);
  const filtered = options.filter(option => option.label.toLowerCase().includes(query.trim().toLowerCase()));

  useLayoutEffect(() => {
    if (open) (search.current ?? list.current)?.focus({ preventScroll: true });
  }, [open]);

  useLayoutEffect(() => {
    const track = list.current;
    const item = activeOption.current;
    if (!open || !track || !item) return;
    const bounds = track.getBoundingClientRect();
    const row = item.getBoundingClientRect();
    if (row.top < bounds.top) track.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) track.scrollTop += row.bottom - bounds.bottom;
  }, [active, open, query]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function show(fromEnd = false) {
    setQuery("");
    const index = options.findIndex(option => option.value === value);
    setActive(index >= 0 ? index : fromEnd ? options.length - 1 : 0);
    setOpen(true);
  }

  function close(restore = false) {
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }

  function choose(option: Option) {
    close(true);
    onChange(option.value);
  }

  function handleKeys(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (!filtered.length) {
      if (event.key === "Enter") event.preventDefault();
      return;
    }
    if (event.target === search.current && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      list.current?.focus({ preventScroll: true });
      return;
    }
    if (event.key === "Enter" || (event.key === " " && event.target === list.current)) {
      event.preventDefault();
      choose(filtered[active]);
    } else if (event.target === list.current && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const last = filtered.length - 1;
      const next = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
      setActive(next[event.key as keyof typeof next]);
    }
  }

  return <div className="catalog-picker" ref={root} onKeyDown={handleKeys}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <button type="button" ref={trigger} className="picker-trigger" aria-label={`${label}: ${selected?.label ?? "Choose"}`}
      aria-expanded={open} aria-haspopup="listbox" aria-controls={open ? id : undefined}
      onPointerDown={event => { if (open) event.preventDefault(); }}
      onClick={() => open ? close(true) : show()}
      onKeyDown={event => {
        if (!open && ["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault();
          show(event.key === "ArrowUp");
        }
      }}>
      <span>{selected?.label ?? "Choose"}</span><ChevronDown size={16} aria-hidden="true" />
    </button>
    {open && <div className="picker-popup">
      {searchLabel && <input type="search" ref={search} aria-label={searchLabel} placeholder={searchLabel} value={query}
        onChange={event => { setQuery(event.currentTarget.value); setActive(0); }} />}
      <ul id={id} role="listbox" aria-label={label} className="picker-options" tabIndex={0} ref={list}
        aria-activedescendant={filtered.length ? `${id}-${active}` : undefined}>
        {filtered.map((option, index) => <li key={option.value} id={`${id}-${index}`} ref={index === active ? activeOption : null}
          role="option" aria-selected={option.value === value} data-active={index === active || undefined}
          onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
          {option.label}{option.value === value && <Check size={16} aria-hidden="true" />}
        </li>)}
      </ul>
      {!filtered.length && <p role="status" className="picker-empty">No matching options.</p>}
    </div>}
  </div>;
}
