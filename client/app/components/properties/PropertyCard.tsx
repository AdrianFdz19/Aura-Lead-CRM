// components/properties/PropertyCard.tsx
"use client";

import React, { useEffect, useState } from "react";
import { Image as ImageIcon, MapPin, Users } from "lucide-react";

export type PropertyCardType = "HOUSE" | "APARTMENT" | "LAND";
export type PropertyCardStatus = "AVAILABLE" | "OCCUPIED" | "PENDING";
export type PropertyCardOperation = "SALE" | "RENT";
export type PropertyCardCurrency = "MXN" | "USD";

export interface PropertyCardData {
  id: string;
  title: string;
  location: string;
  price: number | string;
  currency?: PropertyCardCurrency;
  operation?: PropertyCardOperation;
  commission: number | string;
  type: PropertyCardType;
  status: PropertyCardStatus;
  leads: number;
  bedrooms?: number | null;
  bathrooms?: number | string | null;
  areaSqm?: number | string | null;
  images: string[];
}

interface PropertyCardProps {
  property: PropertyCardData;
  onSelect: (id: string) => void;
}

const TYPE_LABELS: Record<PropertyCardType, string> = {
  HOUSE: "Casa",
  APARTMENT: "Departamento",
  LAND: "Terreno",
};

const OPERATION_LABELS: Record<PropertyCardOperation, string> = {
  SALE: "Venta",
  RENT: "Renta",
};

const STATUS_STYLES: Record<
  PropertyCardStatus,
  { label: string; badge: string }
> = {
  AVAILABLE: {
    label: "Disponible",
    badge: "text-white bg-emerald-600 shadow-2xs",
  },
  PENDING: {
    label: "Apartada",
    badge: "text-zinc-950 bg-amber-400 shadow-2xs",
  },
  OCCUPIED: {
    label: "Ocupada / Vendida",
    badge: "text-white bg-zinc-900 shadow-2xs",
  },
};

export default function PropertyCard({ property, onSelect }: PropertyCardProps) {
  const gallery = (Array.isArray(property.images) ? property.images : []).filter(
    (img): img is string =>
      typeof img === "string" &&
      img.trim().length > 0 &&
      img !== "/placeholder.jpg"
  );

  const [isHovered, setIsHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!isHovered || gallery.length <= 1) return;

    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % gallery.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isHovered, gallery.length]);

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setActiveIndex(0);
  };

  const statusCfg =
    STATUS_STYLES[property.status] ?? STATUS_STYLES.AVAILABLE;
  const currency = property.currency ?? "MXN";
  const numericPrice =
    typeof property.price === "number"
      ? property.price
      : Number(property.price);
  const formattedPrice = `$${(Number.isFinite(numericPrice) ? numericPrice : 0).toLocaleString("es-MX")} ${currency}`;

  const numericCommission =
    typeof property.commission === "number"
      ? property.commission
      : Number(property.commission);
  const formattedCommission = Number.isFinite(numericCommission)
    ? `${numericCommission}%`
    : "0%";

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(property.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(property.id);
        }
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] hover:border-blue-500/40 hover:shadow-[0_8px_24px_rgba(15,23,42,0.07)] active:scale-[0.985] active:bg-zinc-50/90 active:border-blue-500/50 active:shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all duration-150 ease-out overflow-hidden cursor-pointer flex flex-col focus:outline-none focus:border-blue-500"
    >
      {/* Imagen grande con deslizamiento horizontal de izquierda a derecha */}
      <div className="relative aspect-16/10 w-full bg-zinc-100 overflow-hidden">
        {gallery.length > 0 ? (
          <div
            className="flex h-full w-full transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {gallery.map((src, idx) => (
              <img
                key={`${property.id}-img-${idx}`}
                src={src}
                alt={`${property.title} — foto ${idx + 1}`}
                className="w-full h-full object-cover shrink-0"
              />
            ))}
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
            <ImageIcon className="w-7 h-7 mb-1 stroke-[1.5]" />
            <span className="text-xs font-medium">Sin imágenes</span>
          </div>
        )}

        {/* Etiquetas superiores */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex items-center gap-1 flex-wrap">
            <span
              className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-full ${statusCfg.badge}`}
            >
              {statusCfg.label}
            </span>
            {property.operation && (
              <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-full bg-white/95 text-zinc-800 shadow-2xs">
                {OPERATION_LABELS[property.operation]}
              </span>
            )}
          </div>

          <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-full bg-zinc-900/75 text-white backdrop-blur-xs shrink-0">
            {TYPE_LABELS[property.type] ?? property.type}
          </span>
        </div>

        {/* Indicadores de carrusel cuando hay más de una foto */}
        {gallery.length > 1 && (
          <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
            {gallery.map((_, idx) => (
              <span
                key={`${property.id}-dot-${idx}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === activeIndex
                    ? "w-4 bg-blue-600 shadow-2xs"
                    : "w-1.5 bg-white/80"
                  }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Cuerpo de la tarjeta */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-1">
          <p className="text-lg font-bold tracking-tight tabular-nums text-zinc-900">
            {formattedPrice}
          </p>

          <h2 className="text-[13px] font-semibold text-zinc-900 group-hover:text-blue-600 transition-colors line-clamp-1">
            {property.title}
          </h2>

          <p className="text-xs text-slate-500 flex items-center gap-1.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 stroke-[1.75]" />
            <span className="truncate">{property.location}</span>
          </p>
        </div>

        {/* Pie: comisión y leads con icono circular azul clarito */}
        <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
          <div className="text-slate-500">
            <span>Comisión: </span>
            <span className="font-semibold text-zinc-800 tabular-nums">
              {formattedCommission}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 font-semibold text-zinc-800 tabular-nums">
            <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 inline-flex items-center justify-center">
              <Users className="w-3.5 h-3.5" />
            </span>
            <span>{property.leads ?? 0}</span>
          </div>
        </div>
      </div>
    </article>
  );
}