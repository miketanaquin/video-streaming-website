import type { Metadata } from "next";
import { BrowseCatalog, type BrowseParams } from "@/components/browse-catalog";

export const metadata: Metadata = { title: "Movies" };

export default function Movies({ searchParams }: { searchParams: BrowseParams }) {
  return <BrowseCatalog type="movie" searchParams={searchParams} />;
}
