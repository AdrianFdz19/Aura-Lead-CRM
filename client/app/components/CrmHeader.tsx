'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Bot,
  LogOut,
  User,
  ChevronDown,
  ChevronUp,
  Settings,
  Building2,
  LifeBuoy,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getInitials } from '../utils/getInitials';

interface HeaderUser {
  name?: string;
  email?: string;
  role?: string;
  workspaceName?: string;
}

export default function CrmHeader({ onOpenChat }: { onOpenChat: () => void }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isWorkspaceExpanded, setIsWorkspaceExpanded] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentUser = useStore(
    (state) => state.currentUser as HeaderUser | null
  );

  // Cerrar el menú si se hace click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    useStore.getState().reset();
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/auth/login';
  };

  const displayName = currentUser?.name || 'Cargando...';
  const displaySubtext =
    currentUser?.email ||
    (currentUser?.role ? `Rol: ${currentUser.role}` : 'Sesión activa');
  const workspaceLabel =
    currentUser?.workspaceName || 'AuraLead Real Estate';

  return (
    <header className="h-14 bg-white border-b border-zinc-200/80 flex items-center justify-between px-4 sm:px-6 z-20 shrink-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenChat}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200/90 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 rounded-xl text-xs font-semibold shadow-2xs active:bg-zinc-100 transition-colors cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 inline-flex items-center justify-center">
            <Bot size={13} strokeWidth={2} />
          </span>
          <span>AI Assistant</span>
        </button>
      </div>

      {/* Contenedor del Perfil con Popover estilo tarjeta */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-expanded={isMenuOpen}
          className={`flex items-center gap-2.5 cursor-pointer px-3 py-1.5 rounded-full border transition-all ${
            isMenuOpen
              ? 'bg-white border-blue-500 ring-2 ring-blue-500/15'
              : 'bg-white border-zinc-200/90 hover:bg-zinc-50'
          }`}
        >
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs uppercase shrink-0">
            {currentUser?.name ? getInitials(currentUser.name) : '??'}
          </div>

          <span className="hidden sm:inline text-xs font-semibold text-zinc-900 max-w-[130px] truncate">
            {currentUser?.name?.split(' ')[0] || 'Usuario'}
          </span>

          <ChevronDown
            size={14}
            className={`text-slate-500 transition-transform duration-200 ${
              isMenuOpen ? 'rotate-180 text-blue-600' : ''
            }`}
          />
        </button>

        {/* Menú Popover flotante */}
        {isMenuOpen && (
          <div className="absolute right-0 mt-2.5 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-3xl shadow-[0_12px_32px_rgba(15,23,42,0.12)] border border-zinc-200/80 p-4 z-30 space-y-3">
            {/* Cabecera del usuario */}
            <div className="flex items-center gap-3.5 px-1 pt-0.5">
              <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm uppercase shrink-0">
                {currentUser?.name ? getInitials(currentUser.name) : '??'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-zinc-900 truncate">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {displaySubtext}
                </p>
              </div>
            </div>

            {/* Bloque suave interno tipo Mercado Pago: Espacio / Rol actual */}
            <div className="bg-slate-50/90 rounded-2xl p-3 border border-slate-100">
              <button
                type="button"
                onClick={() => setIsWorkspaceExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-semibold text-zinc-800 cursor-pointer"
              >
                <span>Espacio de trabajo</span>
                {isWorkspaceExpanded ? (
                  <ChevronUp size={15} className="text-slate-500" />
                ) : (
                  <ChevronDown size={15} className="text-slate-500" />
                )}
              </button>

              {isWorkspaceExpanded && (
                <div className="mt-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white border border-zinc-200/80 flex items-center justify-center text-blue-600 shrink-0">
                    <Building2 size={16} strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-zinc-900 truncate">
                      {workspaceLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {currentUser?.role ? `Rol: ${currentUser.role}` : 'Equipo comercial'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Opciones principales */}
            <div className="space-y-0.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  window.location.href = '/profile';
                }}
                className="flex items-center gap-3 w-full px-2.5 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer"
              >
                <User size={16} strokeWidth={1.85} className="text-slate-500 shrink-0" />
                <span>Configurar perfil</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  window.location.href = '/settings';
                }}
                className="flex items-center gap-3 w-full px-2.5 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer"
              >
                <Settings size={16} strokeWidth={1.85} className="text-slate-500 shrink-0" />
                <span>Ajustes del CRM</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenChat();
                }}
                className="flex items-center gap-3 w-full px-2.5 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer"
              >
                <LifeBuoy size={16} strokeWidth={1.85} className="text-slate-500 shrink-0" />
                <span>Ayuda y soporte</span>
              </button>
            </div>

            <div className="border-t border-zinc-100 pt-1.5">
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50/80 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut size={16} strokeWidth={1.85} className="shrink-0" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}