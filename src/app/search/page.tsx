import { redirect } from "next/navigation";

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  redirect("/?" + new URLSearchParams({ search: typeof q === "string" ? q.trim().slice(0, 100) : "" }));
}
