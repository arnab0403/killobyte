import type { Metadata } from "next";
import { GalleryView } from "@/components/gallery/gallery-view";

export const metadata: Metadata = {
  title: "Drive Gallery — Killobyte",
};

// Drive Gallery page where users browse their images and pick the ones to compress.
export default function GalleryPage() {
  return <GalleryView />;
}
