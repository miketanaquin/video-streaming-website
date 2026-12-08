import { ChevronLeft, ChevronRight } from "lucide-react";

export function ListPagination({ label, page, pages, onChange }: {
  label: string; page: number; pages: number; onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return <nav className="pagination compact-pagination" aria-label={label}>
    <button className="button secondary" type="button" aria-disabled={page === 1} onClick={() => page > 1 && onChange(page - 1)}>
      <ChevronLeft size={16} aria-hidden="true" />Previous
    </button>
    <span role="status">{page} of {pages}</span>
    <button className="button secondary" type="button" aria-disabled={page === pages} onClick={() => page < pages && onChange(page + 1)}>
      Next<ChevronRight size={16} aria-hidden="true" />
    </button>
  </nav>;
}
