'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, LogOut, User, ChevronDown, Settings } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { getInitials } from '../utils/getInitials';

export default function CrmHeader({ onOpenChat }: { onOpenChat: () => void }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentUser = useStore((state) => state.currentUser);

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

  return (
    <header className="h-14 bg-white border-b border-zinc-200/90 flex items-center justify-between px-6 z-20 shrink-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenChat}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-zinc-200/90 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 rounded-md text-xs font-medium shadow-[0_1px_1px_rgba(0,0,0,0.03)] active:bg-zinc-100 transition-colors cursor-pointer"
        >
          <Bot size={15} strokeWidth={1.75} className="text-zinc-500" />
          <span>AI Assistant</span>
        </button>
      </div>

      {/* Contenedor del Perfil con Dropdown */}
      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="flex items-center gap-2.5 cursor-pointer hover:bg-zinc-50 px-2 py-1 rounded-md transition-colors"
        >
          <div className="w-7 h-7 rounded-md bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 font-semibold text-xs uppercase shrink-0">
            {currentUser ? getInitials(currentUser.name) : '??'}
          </div>

          {/* Oculto en móvil, visible en md en adelante */}
          <div className="hidden md:flex items-center gap-2 text-left">
            <div className="leading-tight">
              <p className="text-xs font-medium text-zinc-900">
                {currentUser?.name || 'Cargando...'}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-medium mt-0.5">
                {currentUser?.role}
              </p>
            </div>
            <ChevronDown size={13} className="text-zinc-400" />
          </div>
        </button>

        {/* Menú Dropdown sobrio */}
        {isMenuOpen && (
          <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.08)] border border-zinc-200/90 py-1 z-30">
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                window.location.href = '/profile';
              }}
              className="flex items-center gap-2.5 w-full px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <User size={14} strokeWidth={1.75} className="text-zinc-500" />
              <span>Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                window.location.href = '/settings';
              }}
              className="flex items-center gap-2.5 w-full px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <Settings size={14} strokeWidth={1.75} className="text-zinc-500" />
              <span>Settings</span>
            </button>
            <div className="border-t border-zinc-100 my-1" />
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2.5 w-full px-3 py-1.5 text-xs text-red-600 hover:bg-red-50/70 transition-colors cursor-pointer"
            >
              <LogOut size={14} strokeWidth={1.75} />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}