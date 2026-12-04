"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  MessagesSquare,
  ShieldUser,
  Settings,
} from "lucide-react";

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  onlyAdmin?: boolean;
}

const navLinks: NavItem[] = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Properties", path: "/properties", icon: Building2 },
  { name: "Leads", path: "/leads", icon: Users },
  { name: "Team", path: "/team", icon: ShieldUser },
  { name: "Chats", path: "/chat", icon: MessagesSquare },
  // { name: "Settings", path: "/settings", icon: Settings, onlyAdmin: true },
];

export default function MobileBottomNav({
  user,
}: {
  user: { role: string } | null;
}) {
  const pathname = usePathname();
  const isAdmin = user?.role === "ADMIN";

  const filteredLinks = navLinks.filter((link) => {
    if (link.onlyAdmin && !isAdmin) return false;
    return true;
  });

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-zinc-200/80 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-stretch justify-around h-16 px-1">
        {filteredLinks.map((link) => {
          const IconComponent = link.icon;
          const isActive =
            pathname === link.path || pathname?.startsWith(`${link.path}/`);

          return (
            <Link
              key={link.path}
              href={link.path}
              aria-current={isActive ? "page" : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 transition-colors duration-150 select-none ${
                isActive
                  ? "text-blue-600"
                  : "text-slate-500 hover:text-zinc-900 active:bg-zinc-100/70"
              }`}
            >
              <div
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? "bg-blue-50" : "bg-transparent"
                }`}
              >
                <IconComponent
                  size={19}
                  className={isActive ? "text-blue-600 stroke-[2.2]" : "stroke-[1.9]"}
                />
              </div>
              <span
                className={`text-[10px] leading-none tracking-tight truncate max-w-full ${
                  isActive ? "font-semibold text-blue-600" : "font-medium"
                }`}
              >
                {link.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}