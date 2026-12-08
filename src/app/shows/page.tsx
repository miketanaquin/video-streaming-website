import type { Metadata } from "next";
import { BrowseCatalog, type BrowseParams } from "@/components/browse-catalog";

export const metadata: Metadata = { title: "Shows" };

export default function Shows({ searchParams }: { searchParams: BrowseParams }) {
  return <BrowseCatalog type="tv" searchParams={searchParams} />;
}
