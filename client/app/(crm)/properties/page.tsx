// app/properties/page.tsx
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpDown,
  Building2,
  Image as ImageIcon,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
  Users,
} from "lucide-react";
import PropertyCard, {
  type PropertyCardCurrency,
  type PropertyCardData,
  type PropertyCardOperation,
  type PropertyCardStatus,
  type PropertyCardType,
} from "@/components/properties/PropertyCard";

type PropertyType = PropertyCardType;
type PropertyStatus = PropertyCardStatus;
type PropertyOperation = PropertyCardOperation;
type Currency = PropertyCardCurrency;
type PropertyItem = PropertyCardData;
type ViewMode = "cards" | "rows";

interface PropertiesResponse {
  items: PropertyItem[];
  nextCursor: string | null;
  hasMore: boolean;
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

const STATUS_STYLES: Record<
  PropertyCardStatus,
  { label: string; badge: string }
> = {
  AVAILABLE: {
    label: "Disponible",
    badge: "text-emerald-800 bg-emerald-50 shadow-2xs",
  },
  PENDING: {
    label: "Apartada",
    badge: "text-amber-900 bg-amber-50 shadow-2xs",
  },
  OCCUPIED: {
    label: "Ocupada / Vendida",
    badge: "text-white bg-zinc-900 shadow-2xs",
  },
};

const PAGE_LIMIT = 10;

export default function PropertiesPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | PropertyType>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PropertyStatus>("ALL");
  const [sortPrice, setSortPrice] = useState<"desc" | "asc">("desc");
  const [operationFilter, setOperationFilter] = useState<
    "ALL" | PropertyOperation
  >("ALL");

  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // Estados de paginación por páginas basadas en tu cursor
  const [cursorHistory, setCursorHistory] = useState<(string | null)[]>([null]);
  const [pageIndex, setPageIndex] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const router = useRouter();

  // Pequeño debounce para búsquedas en el servidor
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProperties = useCallback(
    async (
      options: { targetPageIndex?: number; cursor?: string | null } = {}
    ) => {
      const targetIdx = options.targetPageIndex ?? 0;
      const activeCursor =
        options.cursor !== undefined
          ? options.cursor
          : cursorHistory[targetIdx] ?? null;

      try {
        setIsLoading(true);
        setErrorMsg(null);

        const params = new URLSearchParams();
        params.set("limit", String(PAGE_LIMIT));
        params.set("sortPrice", sortPrice);
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (typeFilter !== "ALL") params.set("type", typeFilter);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (operationFilter !== "ALL") params.set("operation", operationFilter);
        if (activeCursor) params.set("cursor", activeCursor);

        const res = await fetch(`/api/properties?${params.toString()}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as PropertiesResponse & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(
            data.error || "No se pudieron cargar las propiedades."
          );
        }

        const incoming = Array.isArray(data.items) ? data.items : [];
        const incomingHasMore = Boolean(data.hasMore);
        const incomingNextCursor = data.nextCursor ?? null;

        setProperties(incoming);
        setPageIndex(targetIdx);
        setHasMore(incomingHasMore);
        setNextCursor(incomingNextCursor);

        // Guardamos el cursor de la siguiente página para poder volver con "Anterior"
        setCursorHistory((prev) => {
          const copy = [...prev];
          copy[targetIdx] = activeCursor;
          if (incomingHasMore && incomingNextCursor) {
            copy[targetIdx + 1] = incomingNextCursor;
          } else {
            copy.length = targetIdx + 1;
          }
          return copy;
        });
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Error al obtener el inventario."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [
      debouncedSearch,
      typeFilter,
      statusFilter,
      operationFilter,
      sortPrice,
      cursorHistory,
    ]
  );

  // Reiniciar a la página 1 cuando cambian búsqueda, filtros u orden
  useEffect(() => {
    setCursorHistory([null]);
    setPageIndex(0);
    fetchProperties({ targetPageIndex: 0, cursor: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, typeFilter, statusFilter, operationFilter, sortPrice]);

  const handlePrevPage = () => {
    if (pageIndex <= 0 || isLoading) return;
    const prevIdx = pageIndex - 1;
    fetchProperties({
      targetPageIndex: prevIdx,
      cursor: cursorHistory[prevIdx] ?? null,
    });
  };

  const handleNextPage = () => {
    if (!hasMore || !nextCursor || isLoading) return;
    const nextIdx = pageIndex + 1;
    fetchProperties({ targetPageIndex: nextIdx, cursor: nextCursor });
  };

  const handleSelectProperty = (id: string) => {
    router.push(`/properties/${id}`);
  };

  const formatPrice = (
    amount: number | string,
    currency: Currency = "MXN"
  ) => {
    const numeric = typeof amount === "number" ? amount : Number(amount);
    const safeAmount = Number.isFinite(numeric) ? numeric : 0;
    return `$${safeAmount.toLocaleString("es-MX")} ${currency}`;
  };

  const formatCommission = (commission: number | string) => {
    const numeric =
      typeof commission === "number" ? commission : Number(commission);
    return Number.isFinite(numeric) ? `${numeric}%` : "0%";
  };

  const getFirstValidImage = (images: string[] | undefined) => {
    if (!Array.isArray(images) || images.length === 0) return null;
    const first = images[0];
    if (!first || first === "/placeholder.jpg") return null;
    return first;
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-8">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              Propiedades
            </h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold tabular-nums bg-white text-zinc-700 border border-zinc-200/90 rounded-full shadow-2xs">
              {properties.length}
              {hasMore ? "+" : ""}
            </span>
          </div>
          <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
            Inventario de propiedades, disponibilidad y leads interesados.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Switch de vista: Tarjetas / Filas */}
          <div
            role="group"
            aria-label="Modo de visualización"
            className="inline-flex p-1 bg-white border border-zinc-200/90 rounded-xl shadow-2xs self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-pressed={viewMode === "cards"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${viewMode === "cards"
                ? "bg-blue-50 text-blue-600"
                : "text-slate-600 hover:text-zinc-900"
                }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Tarjetas</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("rows")}
              aria-pressed={viewMode === "rows"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${viewMode === "rows"
                ? "bg-blue-50 text-blue-600"
                : "text-slate-600 hover:text-zinc-900"
                }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Filas</span>
            </button>
          </div>

          <Link
            href="/properties/new"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar propiedad</span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-center justify-between gap-3"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() =>
              fetchProperties({
                targetPageIndex: pageIndex,
                cursor: cursorHistory[pageIndex] ?? null,
              })
            }
            className="underline font-semibold cursor-pointer shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Barra de búsqueda y filtros */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-lg">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, ubicación o descripción..."
            className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-[13px] bg-zinc-50/90 border border-zinc-200/90 rounded-xl text-zinc-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por tipo"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as "ALL" | PropertyType)
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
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
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="ALL">Todos los estatus</option>
            <option value="AVAILABLE">Disponible</option>
            <option value="PENDING">Apartada</option>
            <option value="OCCUPIED">Ocupada / Vendida</option>
          </select>

          <select
            aria-label="Filtrar por operación"
            value={operationFilter}
            onChange={(e) =>
              setOperationFilter(e.target.value as "ALL" | PropertyOperation)
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
          >
            <option value="ALL">Venta y renta</option>
            <option value="SALE">Venta</option>
            <option value="RENT">Renta</option>
          </select>

          <button
            type="button"
            onClick={() =>
              setSortPrice((prev) => (prev === "desc" ? "asc" : "desc"))
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-blue-600" />
            <span>
              Precio: {sortPrice === "desc" ? "Mayor a menor" : "Menor a mayor"}
            </span>
          </button>
        </div>
      </div>

      {/* Contenido principal: Cargando / Vacío / Tarjetas / Filas */}
      {isLoading ? (
        viewMode === "cards" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white rounded-2xl border border-zinc-200/80 overflow-hidden animate-pulse"
              >
                <div className="aspect-16/10 w-full bg-zinc-100" />
                <div className="p-4 space-y-2.5">
                  <div className="h-5 w-32 rounded-lg bg-zinc-100" />
                  <div className="h-4 w-3/4 rounded bg-zinc-100" />
                  <div className="h-3.5 w-1/2 rounded bg-zinc-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-6 space-y-3">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-14 rounded-xl bg-zinc-100/80 animate-pulse"
              />
            ))}
          </div>
        )
      ) : properties.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200/80 py-14 px-4 text-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Building2 className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-zinc-800">
            No hay propiedades que coincidan
          </p>
          <p className="text-xs text-slate-500">
            Ajusta los filtros de búsqueda o registra una nueva propiedad.
          </p>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {properties.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              onSelect={handleSelectProperty}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden">
          {/* Tabla en escritorio */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Propiedad</th>
                  <th className="py-3 px-5">Tipo</th>
                  <th className="py-3 px-5">Estatus</th>
                  <th className="py-3 px-5 text-right">Precio</th>
                  <th className="py-3 px-5 text-right">Comisión</th>
                  <th className="py-3 px-5 text-right">Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-[13px]">
                {properties.map((prop) => {
                  const statusCfg =
                    STATUS_STYLES[prop.status] ?? STATUS_STYLES.AVAILABLE;
                  const coverUrl = getFirstValidImage(prop.images);

                  return (
                    <tr
                      key={prop.id}
                      onClick={() => handleSelectProperty(prop.id)}
                      className="hover:bg-zinc-50/90 active:bg-zinc-100/90 transition-colors duration-150 ease-out cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-14 h-11 rounded-xl bg-zinc-100 border border-zinc-200/70 flex items-center justify-center overflow-hidden shrink-0">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={prop.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-zinc-400 stroke-[1.5]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-zinc-900 truncate">
                              {prop.title}
                            </p>
                            <p className="text-xs text-slate-500 flex items-center gap-1.5 min-w-0">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 stroke-[1.75]" />
                              <span className="truncate">{prop.location}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-zinc-700 font-medium whitespace-nowrap">
                        {TYPE_LABELS[prop.type] ?? prop.type}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${statusCfg.badge}`}
                          >
                            {statusCfg.label}
                          </span>
                          {prop.operation && (
                            <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full bg-zinc-100 text-zinc-700">
                              {OPERATION_LABELS[prop.operation]}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right font-bold tabular-nums text-zinc-900 whitespace-nowrap">
                        {formatPrice(prop.price, prop.currency)}
                      </td>
                      <td className="py-3.5 px-5 text-right tabular-nums text-slate-600 whitespace-nowrap">
                        {formatCommission(prop.commission)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center justify-end gap-1.5 font-semibold tabular-nums text-zinc-800">
                          <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 inline-flex items-center justify-center">
                            <Users className="w-3.5 h-3.5" />
                          </span>
                          <span>{prop.leads ?? 0}</span>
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
            {properties.map((prop) => {
              const statusCfg =
                STATUS_STYLES[prop.status] ?? STATUS_STYLES.AVAILABLE;
              const coverUrl = getFirstValidImage(prop.images);

              return (
                <div
                  onClick={() => handleSelectProperty(prop.id)}
                  key={prop.id}
                  className="p-4 space-y-2.5 cursor-pointer hover:bg-zinc-50/70 active:scale-[0.99] active:bg-zinc-100/90 transition-all duration-150 ease-out"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-10 rounded-xl bg-zinc-100 border border-zinc-200/70 flex items-center justify-center overflow-hidden shrink-0">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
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
                        <p className="text-[11px] text-slate-500 truncate">
                          {prop.location} ·{" "}
                          {TYPE_LABELS[prop.type] ?? prop.type}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {prop.operation && (
                        <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-medium rounded-full bg-zinc-100 text-zinc-700">
                          {OPERATION_LABELS[prop.operation]}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 text-[10px] font-semibold rounded-full ${statusCfg.badge}`}
                      >
                        {statusCfg.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="font-bold tabular-nums text-zinc-950">
                      {formatPrice(prop.price, prop.currency)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-blue-600" />
                      <span>{prop.leads ?? 0} leads</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Paginación por cursor con botones Anterior y Siguiente */}
      {!isLoading && properties.length > 0 && (pageIndex > 0 || hasMore) && (
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>
              Página{" "}
              <strong className="font-semibold text-zinc-900">
                {pageIndex + 1}
              </strong>
            </span>
            <span>·</span>
            <span>{properties.length} en esta vista</span>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={pageIndex === 0 || isLoading}
              className="px-3.5 py-2 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200/90 rounded-xl hover:bg-zinc-50 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              Anterior
            </button>

            <button
              type="button"
              onClick={handleNextPage}
              disabled={!hasMore || !nextCursor || isLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}