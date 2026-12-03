import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getPublicUrl } from "@/lib/s3";
import {
  ArrowLeft,
  Building2,
  Edit,
  Mail,
  Phone,
  Shield,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";

export default async function AgentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();

  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/team");

  const { id: agentId } = await params;

  // Buscar al agente validando que pertenezca al mismo tenant
  const rawAgent = await prisma.user.findFirst({
    where: {
      id: agentId,
      tenantId: session.tenantId,
    },
    include: {
      assignedLeads: true,
      tenant: { select: { name: true } },
    },
  });

  if (!rawAgent) {
    redirect("/team");
  }

  // Resolver avatar de S3 si existe
  let agentAvatarUrl: string | null = null;
  if (rawAgent.avatar) {
    try {
      agentAvatarUrl = await getPublicUrl(rawAgent.avatar);
    } catch (err) {
      console.error("Error fetching agent avatar:", err);
    }
  }

  const agent = { ...rawAgent, avatar: agentAvatarUrl };
  const roleLabel = agent.role === "ADMIN" ? "Admin" : "Asesor de ventas";

  const initials = agent.name
    ? agent.name
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .join("")
        .substring(0, 2)
        .toUpperCase()
    : "AG";

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-8">
      {/* Encabezado con botón circular de regreso y acción secundaria de editar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Link
            href="/team"
            aria-label="Volver a Gestión de Equipo"
            title="Volver a Gestión de Equipo"
            className="w-9 h-9 rounded-full bg-white border border-zinc-200/90 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 flex items-center justify-center shadow-2xs transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2]" />
          </Link>

          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900 truncate">
              Perfil del agente
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5 truncate">
              Información de contacto, rol y cartera de leads asignados.
            </p>
          </div>
        </div>

        <Link
          href={`/team/${agent.id}/edit`}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-zinc-900 rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer shrink-0"
        >
          <Edit className="w-3.5 h-3.5 text-slate-500" />
          <span>Editar agente</span>
        </Link>
      </div>

      {/* Tarjeta principal de perfil */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left min-w-0">
            {agent.avatar ? (
              <img
                src={agent.avatar}
                alt={agent.name || "Avatar del agente"}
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
                  {agent.name}
                </h2>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                    agent.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-zinc-100 text-zinc-600 border-zinc-200"
                  }`}
                >
                  {agent.isActive ? "Activo" : "Inactivo"}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  {agent.role === "ADMIN" ? (
                    <Shield className="w-3.5 h-3.5 text-blue-600" />
                  ) : (
                    <User className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{roleLabel}</span>
                </span>

                {agent.tenant?.name && (
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span className="capitalize">{agent.tenant.name}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Dos mini-métricas lado a lado */}
          <div className="grid grid-cols-2 gap-3 shrink-0 w-full sm:w-auto">
            <div className="bg-slate-50/90 border border-slate-100 rounded-2xl px-4 py-3 text-center min-w-[120px]">
              <p className="text-[11px] font-medium text-slate-500">
                Leads asignados
              </p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums mt-0.5">
                {agent.assignedLeads.length}
              </p>
            </div>

            <div className="bg-slate-50/90 border border-slate-100 rounded-2xl px-4 py-3 text-center min-w-[120px]">
              <p className="text-[11px] font-medium text-slate-500">Cierres</p>
              <p className="text-xl font-bold text-zinc-900 tabular-nums mt-0.5">
                0
              </p>
            </div>
          </div>
        </div>

        {/* Datos de contacto rápido */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100">
          <a
            href={`mailto:${agent.email}`}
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
                {agent.email}
              </p>
            </div>
          </a>

          {agent.phone ? (
            <a
              href={`tel:${agent.phone}`}
              className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition"
            >
              <div className="w-9 h-9 rounded-full bg-white border border-zinc-200/80 text-blue-600 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Teléfono
                </p>
                <p className="text-xs font-semibold text-zinc-900 tabular-nums truncate">
                  {agent.phone}
                </p>
              </div>
            </a>
          ) : (
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-100">
              <div className="w-9 h-9 rounded-full bg-white border border-zinc-200/80 text-slate-400 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Teléfono
                </p>
                <p className="text-xs font-medium text-slate-400">
                  Sin teléfono registrado
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sección de Leads Asignados */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Leads bajo la responsabilidad de{" "}
              <span className="capitalize">{agent.name}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Prospectos y oportunidades actualmente vinculados a este agente.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold tabular-nums bg-slate-50 text-zinc-700 border border-zinc-200/80 rounded-full self-start sm:self-auto">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{agent.assignedLeads.length} leads</span>
          </span>
        </div>

        {agent.assignedLeads.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 mx-auto mb-3 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-zinc-800">
              Sin leads asignados por ahora
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Cuando se asignen nuevos prospectos a{" "}
              <span className="capitalize">{agent.name}</span>, aparecerán aquí.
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
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs sm:text-[13px] text-zinc-700">
                {agent.assignedLeads.map((lead) => {
                  const leadRecord = lead as Record<string, unknown>;
                  const displayName =
                    (typeof leadRecord.name === "string" && leadRecord.name) ||
                    (typeof leadRecord.companyName === "string" &&
                      leadRecord.companyName) ||
                    "Sin nombre";
                  const contactInfo =
                    (typeof leadRecord.phone === "string" && leadRecord.phone) ||
                    (typeof leadRecord.email === "string" && leadRecord.email) ||
                    "No disponible";
                  const leadStatus =
                    (typeof leadRecord.status === "string" &&
                      leadRecord.status) ||
                    "Activo";

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-zinc-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-semibold text-zinc-900 capitalize">
                        {displayName}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                        {contactInfo}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                          {leadStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}