// app/properties/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Image as ImageIcon,
  MapPin,
  Plus,
  Search,
  Users,
} from "lucide-react";

type PropertyType = "HOUSE" | "APARTMENT" | "LAND";
type PropertyStatus = "AVAILABLE" | "OCCUPIED" | "PENDING";

interface PropertyItem {
  id: string;
  title: string;
  location: string;
  price: number;
  commission: number;
  type: PropertyType;
  status: PropertyStatus;
  leads: number;
  images: string[];
}

const SAMPLE_PROPERTIES: PropertyItem[] = [
  {
    id: "1",
    title: "Residencia Las Ánimas — Jardín y Doble Altura",
    location: "Indeco Ánimas, Xalapa",
    price: 4250000,
    commission: 5,
    type: "HOUSE",
    status: "AVAILABLE",
    leads: 7,
    images: [],
  },
  {
    id: "2",
    title: "Departamento Piso 6 — Vista Panorámica",
    location: "Centro Histórico, Xalapa",
    price: 2180000,
    commission: 4.5,
    type: "APARTMENT",
    status: "PENDING",
    leads: 12,
    images: [],
  },
  {
    id: "3",
    title: "Terreno Habitacional 420 m²",
    location: "Monte Magno, Xalapa",
    price: 1650000,
    commission: 6,
    type: "LAND",
    status: "AVAILABLE",
    leads: 3,
    images: [],
  },
  {
    id: "4",
    title: "Casa en Privada con Roof Garden",
    location: "El Mirador, Xalapa",
    price: 3590000,
    commission: 5,
    type: "HOUSE",
    status: "OCCUPIED",
    leads: 5,
    images: [],
  },
];

const TYPE_LABELS: Record<PropertyType, string> = {
  HOUSE: "Casa",
  APARTMENT: "Departamento",
  LAND: "Terreno",
};

const STATUS_STYLES: Record<PropertyStatus, { label: string; badge: string }> = {
  AVAILABLE: {
    label: "Disponible",
    badge: "bg-zinc-100 text-zinc-800 border-zinc-200",
  },
  PENDING: {
    label: "Apartada",
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
  },
  OCCUPIED: {
    label: "Ocupada / Vendida",
    badge: "bg-zinc-900 text-white border-zinc-900",
  },
};

export default function PropertiesPage() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | PropertyType>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PropertyStatus>("ALL");

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_PROPERTIES.filter((item) => {
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      const matchesType = typeFilter === "ALL" || item.type === typeFilter;
      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;
      return matchesQuery && matchesType && matchesStatus;
    });
  }, [search, typeFilter, statusFilter]);

  const formatPrice = (amount: number) =>
    `$${amount.toLocaleString("es-MX")} MXN`;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">
              Properties
            </h1>
            <span className="px-2 py-0.5 text-xs font-medium tabular-nums bg-white text-zinc-600 border border-zinc-200/90 rounded-md">
              {filteredProperties.length}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-zinc-500 mt-0.5">
            Inventario de propiedades, disponibilidad y leads interesados.
          </p>
        </div>

        <Link
          href="/properties/new"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 sm:py-1.5 text-xs sm:text-[13px] font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-md shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Property</span>
        </Link>
      </div>

      {/* Contenedor principal con sombra sutil tipo Facebook */}
      <div className="bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
        {/* Barra de búsqueda y filtros */}
        <div className="p-4 sm:px-5 border-b border-zinc-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-lg">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por título o ubicación..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-[13px] bg-zinc-50/70 border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-zinc-400 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filtrar por tipo"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "ALL" | PropertyType)}
              className="px-3 py-2 text-xs sm:text-[13px] font-medium bg-white border border-zinc-200 rounded-md text-zinc-700 shadow-[0_1px_1px_rgba(0,0,0,0.03)] focus:outline-none focus:border-zinc-400"
            >
              <option value="ALL">Todos los tipos</option>
              <option value="HOUSE">Casa</option>
              <option value="APARTMENT">Departamento</option>
              <option value="LAND">Terreno</option>
            </select>

            <select
              aria-label="Filtrar por estatus"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | PropertyStatus)
              }
              className="px-3 py-2 text-xs sm:text-[13px] font-medium bg-white border border-zinc-200 rounded-md text-zinc-700 shadow-[0_1px_1px_rgba(0,0,0,0.03)] focus:outline-none focus:border-zinc-400"
            >
              <option value="ALL">Todos los estatus</option>
              <option value="AVAILABLE">Disponible</option>
              <option value="PENDING">Apartada</option>
              <option value="OCCUPIED">Ocupada / Vendida</option>
            </select>
          </div>
        </div>

        {/* Tabla en escritorio */}
        {filteredProperties.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <Building2 className="w-6 h-6 text-zinc-400 mx-auto mb-2 stroke-[1.5]" />
            <p className="text-sm font-medium text-zinc-800">
              No hay propiedades que coincidan
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Ajusta los filtros de búsqueda o registra una nueva propiedad.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200/80 bg-zinc-50/60 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                    <th className="py-3 px-5">Propiedad</th>
                    <th className="py-3 px-5">Tipo</th>
                    <th className="py-3 px-5">Estatus</th>
                    <th className="py-3 px-5">Precio</th>
                    <th className="py-3 px-5">Comisión</th>
                    <th className="py-3 px-5 text-right">Leads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-[13px]">
                  {filteredProperties.map((prop) => {
                    const statusCfg = STATUS_STYLES[prop.status];
                    return (
                      <tr
                        key={prop.id}
                        className="hover:bg-zinc-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-14 h-11 rounded-md bg-zinc-100 border border-zinc-200/80 flex items-center justify-center overflow-hidden shrink-0">
                              {prop.images[0] ? (
                                <img
                                  src={prop.images[0]}
                                  alt={prop.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-zinc-400 stroke-[1.5]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-zinc-900 truncate">
                                {prop.title}
                              </p>
                              <p className="text-xs text-zinc-500 flex items-center gap-1 mt-0.5 truncate">
                                <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <span className="truncate">{prop.location}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-zinc-700 font-medium whitespace-nowrap">
                          {TYPE_LABELS[prop.type]}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded border ${statusCfg.badge}`}
                          >
                            {statusCfg.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 font-semibold tabular-nums text-zinc-900 whitespace-nowrap">
                          {formatPrice(prop.price)}
                        </td>
                        <td className="py-3.5 px-5 tabular-nums text-zinc-600 whitespace-nowrap">
                          {prop.commission}%
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-zinc-700">
                            <Users className="w-3.5 h-3.5 text-zinc-400" />
                            <span>{prop.leads}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Lista compacta en móvil */}
            <div className="md:hidden divide-y divide-zinc-100">
              {filteredProperties.map((prop) => {
                const statusCfg = STATUS_STYLES[prop.status];
                return (
                  <div key={prop.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-10 rounded bg-zinc-100 border border-zinc-200/80 flex items-center justify-center overflow-hidden shrink-0">
                          {prop.images[0] ? (
                            <img
                              src={prop.images[0]}
                              alt={prop.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-zinc-400 stroke-[1.5]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-zinc-900 truncate">
                            {prop.title}
                          </p>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {prop.location} · {TYPE_LABELS[prop.type]}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center px-2 py-0.5 text-[10px] font-medium rounded border shrink-0 ${statusCfg.badge}`}
                      >
                        {statusCfg.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="font-bold tabular-nums text-zinc-950">
                        {formatPrice(prop.price)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 tabular-nums">
                        <Users className="w-3 h-3 text-zinc-400" />
                        <span>{prop.leads} leads</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}