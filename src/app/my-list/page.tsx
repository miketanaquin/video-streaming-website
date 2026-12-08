import type { Metadata } from "next";
import { SavedTitles } from "@/components/viewer-actions";

export const metadata: Metadata = { title: "My List" };

export default function MyList() {
  return <div className="shell interior"><h1>My List</h1><p className="page-intro">Movies and shows saved in this browser.</p><SavedTitles /></div>;
}
