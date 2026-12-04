"use client";

import dynamic from "next/dynamic";
import type { TerrainCell } from "./AlphaTerrain";

// three.js is ~600 kB; load it only in the browser, after the page is interactive.
const AlphaTerrain = dynamic(() => import("./AlphaTerrain"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-box bg-card" />,
});

export function TerrainLoader(props: { cells: TerrainCell[]; rows: number; cols: number }) {
  return <AlphaTerrain {...props} />;
}
