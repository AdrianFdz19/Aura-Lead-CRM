"use client";

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  UserPlus,
  Mail,
  Phone,
  MoreVertical,
  Shield,
  User,
  Search,
  Edit,
  UserX,
  Activity,
} from 'lucide-react';
import AddAgentForm from '@/app/components/AddAgentForm';
import { useStore } from '@/store/useStore';
import { TeamUser } from '@/app/types/user';
import Link from 'next/link';

export default function TeamPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isAddAgentModalOpen, setIsAddAgentModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const team: TeamUser[] = useStore((state) => state.team);
  const currentUser = useStore((state) => state.currentUser);
  const removeAgentFromStore = useStore((state) => state.removeAgent);

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredMembers = useMemo(() => {
    return team.filter((member) => {
      const searchMatch =
        searchTerm === '' ||
        member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const memberRoleFormatted = member.role === 'ADMIN' ? 'ADMIN' : 'AGENT';
      const roleMatch = roleFilter === 'All' || memberRoleFormatted === roleFilter;

      const memberStatusFormatted = member.isActive ? 'Active' : 'Inactive';
      const statusMatch =
        statusFilter === 'All' || memberStatusFormatted === statusFilter;

      return searchMatch && roleMatch && statusMatch;
    });
  }, [team, searchTerm, roleFilter, statusFilter]);

  const toggleMenu = (memberId: string) => {
    setOpenMenuId(openMenuId === memberId ? null : memberId);
  };

  // Eliminar a un agente del equipo
  const deleteAgent = useCallback(
    async (agentId: string) => {
      if (
        !window.confirm(
          '¿Estás seguro de que quieres eliminar a este agente? Esta acción es irreversible y liberará sus leads asignados.'
        )
      ) {
        return;
      }

      try {
        const res = await fetch(`/api/users/${agentId}`, {
          method: 'DELETE',
        });

        if (res.ok) {
          removeAgentFromStore(agentId);
          setOpenMenuId(null);
        } else {
          const errorData = await res.json();
          alert(
            `Error al eliminar el agente: ${errorData.error || 'Inténtalo de nuevo.'}`
          );
        }
      } catch (err) {
        console.error('Error de red o de cliente:', err);
        alert('Ocurrió un error de conexión. Por favor, inténtalo de nuevo.');
      }
    },
    [removeAgentFromStore]
  );

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-8">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              Gestión de Equipo
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-white text-zinc-700 border border-zinc-200/90 rounded-full shadow-2xs">
              {filteredMembers.length}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
            Consulta, administra e invita a los miembros de tu equipo comercial.
          </p>
        </div>

        {currentUser?.role === 'ADMIN' && (
          <button
            type="button"
            onClick={() => setIsAddAgentModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <UserPlus size={15} />
            <span>Agregar agente</span>
          </button>
        )}
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="p-4 sm:px-5 bg-white border border-zinc-200/80 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-[13px] bg-zinc-50/90 border border-zinc-200/90 rounded-xl text-zinc-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por rol"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="All">Todos los roles</option>
            <option value="ADMIN">Admin</option>
            <option value="AGENT">Asesor de ventas</option>
          </select>

          <select
            aria-label="Filtrar por estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="All">Todos los estados</option>
            <option value="Active">Activo</option>
            <option value="Inactive">Inactivo</option>
          </select>
        </div>
      </div>

      {/* Cuadrícula de Miembros del Equipo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredMembers.map((member) => {
          const roleLabel =
            member.role === 'ADMIN' ? 'Admin' : 'Asesor de ventas';
          const isActive = Boolean(member.isActive);
          const statusLabel = isActive ? 'Activo' : 'Inactivo';

          const initials = member.name
            ? member.name
                .split(' ')
                .map((n: string) => n[0])
                .join('')
                .substring(0, 2)
                .toUpperCase()
            : 'US';

          return (
            <div
              key={member.id}
              className="bg-white border border-zinc-200/80 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-blue-500/40 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] p-4 flex flex-col justify-between gap-4 transition-all duration-200"
            >
              {/* 1. Arriba: Avatar a la izquierda + Nombre y Rol + Píldora y menú a la derecha */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {member.avatar ? (
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-11 h-11 rounded-full object-cover border border-zinc-200/80 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                      {initials}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h2 className="font-bold text-zinc-900 text-sm truncate">
                      {member.name}
                    </h2>
                    <div className="flex items-center gap-1 mt-0.5 text-xs text-slate-500 font-medium truncate">
                      {roleLabel === 'Admin' ? (
                        <Shield size={13} className="text-blue-600 shrink-0" />
                      ) : (
                        <User size={13} className="text-slate-400 shrink-0" />
                      )}
                      <span className="truncate">{roleLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full border ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                    }`}
                  >
                    {statusLabel}
                  </span>

                  <div
                    className="relative"
                    ref={openMenuId === member.id ? menuRef : null}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMenu(member.id)}
                      aria-label="Acciones del miembro"
                      className="p-1.5 text-slate-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
                    >
                      <MoreVertical size={16} />
                    </button>

                    {openMenuId === member.id && (
                      <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-2xl shadow-[0_8px_24px_rgba(15,23,42,0.1)] border border-zinc-200/80 p-1.5 z-20">
                        {currentUser?.role === 'ADMIN' && (
                          <>
                            <Link
                              href={`/team/${member.id}`}
                              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 rounded-xl transition-colors"
                            >
                              <User size={14} className="text-slate-400" />
                              <span>Ver perfil</span>
                            </Link>
                            <button
                              type="button"
                              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 rounded-xl transition-colors cursor-pointer"
                            >
                              <Edit size={14} className="text-slate-400" />
                              <span>Editar rol</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 rounded-xl transition-colors cursor-pointer"
                        >
                          <Activity size={14} className="text-slate-400" />
                          <span>Ver actividad</span>
                        </button>

                        {currentUser?.role === 'ADMIN' && (
                          <>
                            <div className="border-t border-zinc-100 my-1" />
                            <button
                              type="button"
                              onClick={() => deleteAgent(member.id)}
                              disabled={currentUser.id === member.id}
                              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50/80 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors cursor-pointer"
                              title={
                                currentUser.id === member.id
                                  ? 'No puedes eliminar tu propia cuenta'
                                  : 'Eliminar agente'
                              }
                            >
                              <UserX size={14} />
                              <span>
                                {currentUser.id === member.id
                                  ? 'No puedes borrarte'
                                  : 'Eliminar agente'}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. En medio: Correo y teléfono en cajita gris sutil */}
              <div className="bg-slate-50/90 border border-slate-100 rounded-xl p-3 space-y-1.5">
                <a
                  href={`mailto:${member.email}`}
                  className="flex items-center gap-2 text-xs text-slate-600 hover:text-blue-600 transition-colors truncate"
                >
                  <Mail size={13} className="text-slate-400 shrink-0" />
                  <span className="truncate">{member.email}</span>
                </a>
                {member.phone ? (
                  <a
                    href={`tel:${member.phone}`}
                    className="flex items-center gap-2 text-xs text-slate-600 hover:text-blue-600 transition-colors"
                  >
                    <Phone size={13} className="text-slate-400 shrink-0" />
                    <span className="tabular-nums truncate">{member.phone}</span>
                  </a>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Phone size={13} className="text-slate-300 shrink-0" />
                    <span>Sin teléfono registrado</span>
                  </div>
                )}
              </div>

              {/* 3. Abajo: Línea divisoria limpia con Leads asignados y Cierres */}
              <div className="pt-3 border-t border-zinc-100 grid grid-cols-2 divide-x divide-zinc-100 text-center">
                <div className="pr-2">
                  <p className="text-[11px] font-medium text-slate-500">
                    Leads asignados
                  </p>
                  <p className="font-bold text-zinc-900 text-sm tabular-nums mt-0.5">
                    {member.leadsCount || 0}
                  </p>
                </div>
                <div className="pl-2">
                  <p className="text-[11px] font-medium text-slate-500">
                    Cierres
                  </p>
                  <p className="font-bold text-zinc-900 text-sm tabular-nums mt-0.5">
                    0
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal para Agregar Nuevo Agente */}
      {isAddAgentModalOpen && (
        <div className="fixed inset-0 bg-zinc-950/50 z-50 flex items-center justify-center p-4">
          <div
            className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_16px_40px_rgba(15,23,42,0.16)] w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-zinc-100">
              <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
                Registrar nuevo agente
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-500 mt-1">
                Completa los datos para invitar a un nuevo miembro al equipo.
              </p>
            </div>

            <div className="overflow-y-auto flex-1">
              <AddAgentForm
                onClose={() => {
                  setIsAddAgentModalOpen(false);
                }}
              />
            </div>

            <div className="p-4 sm:px-6 border-t border-zinc-100 bg-zinc-50/70 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddAgentModalOpen(false)}
                className="px-4 py-2 bg-white border border-zinc-200/90 text-zinc-700 rounded-xl text-xs font-semibold hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <label
                htmlFor="add-agent-submit-button"
                className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-2xs transition-colors"
              >
                Crear agente
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}