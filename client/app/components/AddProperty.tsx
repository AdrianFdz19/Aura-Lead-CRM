"use client";

import Link from "next/link";
import { Plus } from "lucide-react";

export default function AddProperty() {
  return (
    <Link
      href="/properties/new"
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-md shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition-colors"
    >
      <Plus className="w-3.5 h-3.5" />
      <span>Add Property</span>
    </Link>
  );
}