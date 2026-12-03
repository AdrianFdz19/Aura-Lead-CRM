// components/layout/Navbar.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  Settings,
  ChevronLeft,
  ChevronRight,
  MessagesSquare,
  ShieldUser,
} from "lucide-react";

const navLinks = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Properties", path: "/properties", icon: Building2 },
  { name: "Leads", path: "/leads", icon: Users },
  { name: "Team", path: "/team", icon: ShieldUser },
  { name: "Chats", path: "/chat", icon: MessagesSquare },
  { name: "Settings", path: "/settings", icon: Settings, onlyAdmin: true },
];

export default function Navbar({ user }: { user: { role: string } | null }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const pathname = usePathname();
  const isAdmin = user?.role === "ADMIN";

  const filteredLinks = navLinks.filter((link) => {
    if (link.onlyAdmin && !isAdmin) return false;
    return true;
  });

  return (
    <aside
      className={`${
        isExpanded ? "w-56" : "w-16"
      } bg-white border-r border-zinc-200/80 transition-all duration-200 flex flex-col h-full shrink-0 z-20`}
    >
      {/* LOGO FIJO ARRIBA */}
      <div className="h-14 flex items-center justify-between px-3.5 border-b border-zinc-100">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 min-w-0"
          title="AuraLead CRM"
        >
          <span className="w-7 h-7 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center justify-center shadow-2xs shrink-0">
            A
          </span>
          {isExpanded && (
            <span className="text-sm font-bold tracking-tight text-zinc-900 truncate">
              AuraLead CRM
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? "Contraer menú" : "Expandir menú"}
          className="p-1.5 rounded-xl text-slate-500 hover:text-zinc-900 hover:bg-zinc-100 transition cursor-pointer"
        >
          {isExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      <nav className="flex-1 px-2.5 py-3.5 space-y-1 overflow-y-auto">
        {filteredLinks.map((link) => {
          const Icon = link.icon;
          const isActive =
            pathname === link.path || pathname?.startsWith(`${link.path}/`);

          return (
            <Link
              key={link.name}
              href={link.path}
              title={!isExpanded ? link.name : undefined}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors ${
                isActive
                  ? "bg-blue-50 text-blue-600 font-semibold"
                  : "text-slate-600 hover:text-zinc-900 hover:bg-zinc-50 font-medium"
              }`}
            >
              <Icon
                size={17}
                strokeWidth={isActive ? 2.1 : 1.75}
                className={`shrink-0 ${
                  isActive ? "text-blue-600" : "text-slate-400"
                }`}
              />
              {isExpanded && (
                <span className="whitespace-nowrap truncate">{link.name}</span>
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}