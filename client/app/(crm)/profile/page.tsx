"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  Briefcase,
  Building2,
  ChevronRight,
  Edit3,
  Mail,
  Phone,
  Shield,
  User,
  Users,
} from "lucide-react";
import { useStore } from "@/store/useStore";

interface LeadRecord {
  id?: string | null;
  name?: string | null;
  companyName?: string | null;
  phone?: string | null;
  email?: string | null;
  status?: string | null;
}

export default function ProfilePage() {
  const currentUser = useStore((state) => state.currentUser);
  const leads = useStore((state) => state.leads);
  const setLeads = useStore((state) => state.setLeads);

  useEffect(() => {
    let active = true;

    fetch("/api/leads", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        const normalizedLeads = Array.isArray(data)
          ? data
          : Array.isArray(data.items)
            ? data.items
            : null;
        if (normalizedLeads) {
          setLeads(normalizedLeads);
        }
      })
      .catch((err) => {
        console.error("Error al cargar leads del perfil:", err);
      });

    return () => {
      active = false;
    };
  }, [setLeads]);

  if (!currentUser) {
    return (
      <div className="w-full max-w-5xl mx-auto space-y-6 pb-8 animate-pulse">
        <div className="h-14 rounded-2xl bg-white border border-zinc-200/80" />
        <div className="h-56 rounded-2xl bg-white border border-zinc-200/80" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 rounded-2xl bg-white border border-zinc-200/80" />
          <div className="h-24 rounded-2xl bg-white border border-zinc-200/80" />
          <div className="h-24 rounded-2xl bg-white border border-zinc-200/80" />
        </div>
      </div>
    );
  }

  const roleLabel =
    currentUser.role === "ADMIN" ? "Admin" : "Asesor de ventas";

  const initials = currentUser.name
    ? currentUser.name
        .split(" ")
        .filter(Boolean)
        .map((part: string) => part[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "US";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-8">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">
            Mi perfil
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
            Administra tu información personal y revisa tus leads asignados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 mr-1.5 bg-emerald-500 rounded-full" />
            Sesión activa
          </span>

          <Link
            href="/profile/settings"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-zinc-900 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500" />
            <span>Editar perfil</span>
          </Link>
        </div>
      </div>

      {/* Tarjeta principal de usuario */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          {currentUser.avatar ? (
            <img
              src={currentUser.avatar}
              alt={currentUser.name || "Avatar del usuario"}
              className="w-20 h-20 rounded-full object-cover border border-zinc-200/90 shadow-2xs shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-xl uppercase shrink-0">
              {initials}
            </div>
          )}

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <h2 className="text-xl font-bold text-zinc-900 capitalize truncate">
                {currentUser.name}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                {currentUser.role === "ADMIN" ? (
                  <Shield className="w-3 h-3" />
                ) : (
                  <User className="w-3 h-3" />
                )}
                <span>{roleLabel}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  Espacio:{" "}
                  <strong className="font-semibold text-zinc-700 capitalize">
                    {currentUser.tenant?.name || currentUser.tenantId}
                  </strong>
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-zinc-100">
          <a
            href={`mailto:${currentUser.email}`}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition"
          >
            <div className="w-9 h-9 rounded-full bg-white border border-zinc-200/80 text-blue-600 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Correo electrónico
              </p>
              <p className="text-xs font-semibold text-zinc-900 truncate">
                {currentUser.email}
              </p>
            </div>
          </a>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100">
            <div className="w-9 h-9 rounded-full bg-white border border-zinc-200/80 text-blue-600 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Rol en el sistema
              </p>
              <p className="text-xs font-semibold text-zinc-900">
                {roleLabel}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs / Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Leads asignados
            </p>
            <p className="text-2xl font-bold text-zinc-900 tabular-nums mt-0.5">
              {leads.length}
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Cierres activos
            </p>
            <p className="text-2xl font-bold text-zinc-900 tabular-nums mt-0.5">
              0
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Estado operativo
            </p>
            <p className="text-sm font-bold text-emerald-700 mt-1">
              En línea
            </p>
          </div>
        </div>
      </div>

      {/* Leads asignados */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-zinc-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Prospectos y leads a tu cargo
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Registros vinculados directamente a tu usuario.
            </p>
          </div>

          <span className="px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-slate-50 text-zinc-700 border border-zinc-200/80 rounded-full shrink-0">
            {leads.length} total
          </span>
        </div>

        {leads.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 mx-auto mb-3 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-zinc-800">
              No tienes leads asignados actualmente
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Los prospectos que te sean asignados en el CRM aparecerán aquí automáticamente.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50/80 text-slate-500 text-[11px] uppercase tracking-wider font-semibold border-b border-zinc-100">
                  <th className="py-3 px-5">Cliente / Lead</th>
                  <th className="py-3 px-5">Contacto</th>
                  <th className="py-3 px-5">Estado</th>
                  <th className="py-3 px-5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs sm:text-[13px] text-zinc-700">
                {leads.map((lead: LeadRecord, index: number) => (
                  <tr
                    key={lead.id || index}
                    className="hover:bg-zinc-50/80 active:bg-zinc-100/80 transition-colors duration-150 cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-semibold text-zinc-900 capitalize">
                      {lead.name || lead.companyName || "Sin nombre"}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{lead.phone || lead.email || "N/D"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                        {lead.status || "Activo"}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <span className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}