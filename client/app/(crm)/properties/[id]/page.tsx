// app/properties/[id]/page.tsx
"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  Edit3,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Share2,
  Users,
} from "lucide-react";

type PropertyType = "HOUSE" | "APARTMENT" | "LAND";
type PropertyStatus = "AVAILABLE" | "OCCUPIED" | "PENDING";
type PropertyOperation = "SALE" | "RENT";
type Currency = "MXN" | "USD";

interface PropertyDetailItem {
  id: string;
  title: string;
  description?: string | null;
  location: string;
  price: number | string;
  currency?: Currency;
  operation?: PropertyOperation;
  commission: number | string;
  type: PropertyType;
  status: PropertyStatus;
  leads?: number;
  bedrooms?: number | null;
  bathrooms?: number | string | null;
  parking?: number | null;
  areaSqm?: number | string | null;
  images: string[];
}

interface PageProps {
  params: Promise<{ id: string }>;
}

const TYPE_LABELS: Record<PropertyType, string> = {
  HOUSE: "Casa",
  APARTMENT: "Departamento",
  LAND: "Terreno",
};

const OPERATION_LABELS: Record<PropertyOperation, string> = {
  SALE: "Venta",
  RENT: "Renta",
};

const STATUS_STYLES: Record<PropertyStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: "Disponible",
    className: "text-emerald-700 bg-emerald-500/10",
  },
  PENDING: {
    label: "Apartada",
    className: "text-amber-700 bg-amber-500/10",
  },
  OCCUPIED: {
    label: "Ocupada",
    className: "text-zinc-700 bg-zinc-500/10",
  },
};

export default function PropertyDetailPage({ params }: PageProps) {
  const { id } = use(params);

  const [property, setProperty] = useState<PropertyDetailItem | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const loadProperty = useCallback(async () => {
    try {
      setLoading(true);
      setNotFound(false);

      const res = await fetch(`/api/properties/${id}`, { cache: "no-store" });
      if (res.status === 404) {
        setNotFound(true);
        setProperty(null);
        return;
      }
      if (!res.ok) {
        throw new Error(`No se pudo cargar la propiedad (${res.status}).`);
      }

      const raw = await res.json();
      const item = raw?.property ?? raw?.data ?? raw;

      const rawImages: unknown[] = Array.isArray(item?.images) ? item.images : [];
      const cleanImages = rawImages
        .filter((img): img is string => typeof img === "string" && img.trim().length > 0)
        .filter((img) => img !== "/placeholder.jpg");

      const normalizedProperty: PropertyDetailItem = {
        id: String(item.id ?? id),
        title: item.title ?? "Propiedad sin título",
        description: item.description ?? null,
        location: item.location ?? "Ubicación no especificada",
        price: item.price ?? 0,
        currency: item.currency === "USD" ? "USD" : "MXN",
        operation: item.operation === "RENT" ? "RENT" : "SALE",
        commission: item.commission ?? 0,
        type:
          item.type === "HOUSE" || item.type === "LAND" || item.type === "APARTMENT"
            ? item.type
            : "APARTMENT",
        status:
          item.status === "OCCUPIED" || item.status === "PENDING" || item.status === "AVAILABLE"
            ? item.status
            : "AVAILABLE",
        leads:
          typeof item.leads === "number"
            ? item.leads
            : typeof item._count?.leads === "number"
              ? item._count.leads
              : 0,
        bedrooms: item.bedrooms ?? null,
        bathrooms: item.bathrooms ?? null,
        parking: item.parking ?? null,
        areaSqm: item.areaSqm ?? item.area ?? null,
        images: cleanImages,
      };

      setProperty(normalizedProperty);
      setActivePhotoIndex(0);
    } catch (err) {
      console.error("Error loading property:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) loadProperty();
  }, [id, loadProperty]);

  const handleShareProperty = async () => {
    try {
      const shareUrl = window.location.href;
      if (navigator.share) {
        await navigator.share({
          title: property?.title || "Propiedad",
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Si el usuario cancela el sheet nativo o falla el portapapeles, no rompemos nada
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-2 space-y-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-zinc-200/70" />
            <div className="space-y-1.5">
              <div className="h-5 w-48 rounded-md bg-zinc-200/70" />
              <div className="h-3.5 w-32 rounded bg-zinc-200/60" />
            </div>
          </div>
          <div className="h-9 w-36 rounded-xl bg-zinc-200/70" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 rounded-2xl bg-white border border-zinc-200/80" />
          <div className="lg:col-span-4 h-80 rounded-2xl bg-white border border-zinc-200/80" />
        </div>
      </div>
    );
  }

  if (notFound || !property) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 text-center space-y-4 bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
        <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Building2 className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-zinc-900">
            Propiedad no encontrada
          </p>
          <p className="text-xs text-zinc-600">
            No pudimos localizar este inmueble en el inventario.
          </p>
        </div>
        <Link
          href="/properties"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a propiedades</span>
        </Link>
      </div>
    );
  }

  const gallery = (property.images || []).filter(
    (img) => img && img !== "/placeholder.jpg"
  );
  const currentCover = gallery[activePhotoIndex] || gallery[0] || null;

  const statusCfg =
    STATUS_STYLES[property.status] ?? STATUS_STYLES.AVAILABLE;
  const currency = property.currency ?? "MXN";
  const priceNum = Number(property.price) || 0;
  const commissionPct = Number(property.commission) || 0;
  const estimatedCommission =
    priceNum > 0 && commissionPct > 0 ? (priceNum * commissionPct) / 100 : null;

  const specs = [
    {
      label: "Recámaras",
      value: property.bedrooms ?? "—",
      icon: BedDouble,
    },
    {
      label: "Baños",
      value: property.bathrooms ?? "—",
      icon: Bath,
    },
    {
      label: "Estacionamiento",
      value: property.parking ?? "—",
      icon: Car,
    },
    {
      label: "Superficie",
      value: property.areaSqm ? `${property.areaSqm} m²` : "—",
      icon: Maximize2,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      {/* Encabezado con botón circular de regresar y etiqueta de operación */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <Link
            href="/properties"
            aria-label="Volver a propiedades"
            className="w-9 h-9 rounded-full bg-white border border-zinc-200/90 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-50 flex items-center justify-center shadow-2xs transition shrink-0 mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 text-[11px] font-semibold">
                {property.operation
                  ? OPERATION_LABELS[property.operation]
                  : "Venta"}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusCfg.className}`}
              >
                {statusCfg.label}
              </span>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              {property.title}
            </h1>

            <p className="text-xs text-zinc-600 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0 stroke-[1.75]" />
              <span>{property.location}</span>
            </p>
          </div>
        </div>

        <Link
          href={`/properties/${id}/edit`}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200/90 hover:bg-zinc-50 rounded-xl shadow-2xs transition"
        >
          <Edit3 className="w-3.5 h-3.5 text-zinc-500" />
          <span>Editar propiedad</span>
        </Link>
      </div>

      {/* Contenido en 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden">
          <div className="aspect-16/10 w-full bg-zinc-100 flex items-center justify-center overflow-hidden">
            {currentCover ? (
              <img
                src={currentCover}
                alt={property.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center text-zinc-500">
                <ImageIcon className="w-7 h-7 mb-1.5 stroke-[1.5]" />
                <span className="text-xs">Sin fotos disponibles</span>
              </div>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="px-5 py-3 flex items-center gap-2 overflow-x-auto border-t border-zinc-100">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`w-14 h-10 rounded-xl overflow-hidden border shrink-0 transition cursor-pointer ${idx === activePhotoIndex
                      ? "border-blue-600 ring-2 ring-blue-600/15"
                      : "border-zinc-200 opacity-75 hover:opacity-100"
                    }`}
                >
                  <img
                    src={url}
                    alt={`${property.title} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="p-5 sm:p-6 space-y-5">
            {/* 4 cajitas con icono circular azul clarito */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {specs.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="p-3 rounded-2xl bg-zinc-50/70 border border-zinc-200/70 flex items-center gap-2 min-w-0"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 stroke-[1.85]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-zinc-600">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold text-zinc-900 tabular-nums mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <h2 className="text-xs font-semibold text-zinc-900 mb-1.5">
                Descripción
              </h2>
              <p className="text-xs sm:text-[13px] text-zinc-600 leading-relaxed whitespace-pre-line">
                {property.description ||
                  "No se ha agregado una descripción para esta propiedad."}
              </p>
            </div>
          </div>
        </div>

        {/* Tarjeta lateral: Resumen Comercial + CTA principal en azul */}
        <aside className="lg:col-span-4 lg:sticky lg:top-4">
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 space-y-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Resumen Comercial
            </h2>

            <div className="p-4 rounded-2xl bg-zinc-100">
              <p className="text-xs font-medium text-zinc-600">
                Precio de lista
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums text-zinc-900 mt-0.5">
                ${priceNum.toLocaleString("es-MX")}{" "}
                <span className="text-xs font-semibold text-zinc-600">
                  {currency}
                </span>
              </p>
            </div>

            <div className="divide-y divide-zinc-100 text-xs">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-zinc-600">Tipo</span>
                <span className="font-semibold text-zinc-900">
                  {TYPE_LABELS[property.type] ?? property.type}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-zinc-600">Comisión</span>
                <span className="font-semibold text-zinc-900 tabular-nums text-right">
                  {commissionPct}%
                  {estimatedCommission !== null && (
                    <span className="block text-[11px] font-normal text-zinc-600">
                      ≈ $
                      {estimatedCommission.toLocaleString("es-MX", {
                        maximumFractionDigits: 0,
                      })}{" "}
                      {currency}
                    </span>
                  )}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <span className="text-zinc-600 inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-zinc-500 stroke-[1.75]" />
                  <span>Leads</span>
                </span>
                <span className="font-semibold text-zinc-900 tabular-nums">
                  {property.leads ?? 0}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShareProperty}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs transition cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Compartir propiedad</span>
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}