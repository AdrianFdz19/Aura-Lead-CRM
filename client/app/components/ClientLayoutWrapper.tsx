// components/ClientLayoutWrapper.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import CrmHeader from "../components/CrmHeader";
import ChatModal from "../components/ChatModal";
import Navbar from "./Navbar";
import { useMediaQuery } from "../hooks/useMediaQuery";
import MobileBottomNav from "./MobileBottomNav";
import { useStore } from "@/store/useStore";
import { User, TeamUser } from "../types/user";

export default function ClientLayoutWrapper({
  children,
  user,
  initialTeam,
}: {
  children: React.ReactNode;
  user: User | null;
  initialTeam: TeamUser[];
}) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const { setCurrentUser, setInitialTeam } = useStore();
  const initialized = useRef(false);

  // Hidratamos el store solo una vez en el cliente
  useEffect(() => {
    if (user && !initialized.current) {
      setCurrentUser(user);
      setInitialTeam(initialTeam);
      initialized.current = true;
    }
  }, [user, initialTeam, setCurrentUser, setInitialTeam]);

  return (
    <div className="min-h-screen md:h-screen flex flex-col md:flex-row bg-[#F2F3F5] text-zinc-900 overflow-x-hidden md:overflow-hidden">
      {/* Sidebar en escritorio */}
      {!isMobile && (
        <div className="bg-white shrink-0 z-20">
          <Navbar user={user} />
        </div>
      )}

      {/* Columna principal: Header + Contenido */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen md:min-h-0">
        <div className="bg-white shrink-0 z-10">
          <CrmHeader onOpenChat={() => setIsChatOpen(true)} />
        </div>

        <main className="flex-1 min-w-0 overflow-y-auto p-4 md:p-6 bg-[#F2F3F5]">
          {children}
        </main>

        {/* Barra inferior solo en móvil */}
        {isMobile && (
          <div className="bg-white border-t border-zinc-200/90 shrink-0 z-20">
            <MobileBottomNav user={user} />
          </div>
        )}
      </div>

      <ChatModal isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />
    </div>
  );
}