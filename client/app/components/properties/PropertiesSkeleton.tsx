// components/properties/PropertiesSkeleton.tsx
import React from "react";

export default function PropertiesSkeleton() {
  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-4 sm:space-y-5 animate-pulse">
      {/* Encabezado: apilado en móvil, en fila en escritorio */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-28 rounded-md bg-zinc-200/80" />
            <div className="h-5 w-8 rounded-md bg-zinc-200/70" />
          </div>
          <div className="h-3.5 w-52 sm:w-64 rounded bg-zinc-200/60" />
        </div>
        <div className="h-9 sm:h-8 w-full sm:w-32 rounded-md bg-zinc-200/80" />
      </div>

      {/* Contenedor principal */}
      <div className="bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
        {/* Barra de búsqueda y filtros */}
        <div className="p-3.5 sm:px-5 sm:py-4 border-b border-zinc-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="h-9 w-full md:max-w-lg rounded-md bg-zinc-100" />
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full md:w-auto">
            <div className="h-9 w-full sm:w-32 rounded-md bg-zinc-100" />
            <div className="h-9 w-full sm:w-36 rounded-md bg-zinc-100" />
            <div className="h-9 w-full sm:w-32 rounded-md bg-zinc-100" />
            <div className="h-9 w-full sm:w-40 rounded-md bg-zinc-100" />
          </div>
        </div>

        {/* Filas en escritorio */}
        <div className="hidden md:block divide-y divide-zinc-100">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="py-3.5 px-5 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div className="w-14 h-11 rounded-md bg-zinc-100 shrink-0" />
                <div className="space-y-1.5 flex-1 max-w-md">
                  <div className="h-3.5 w-3/4 rounded bg-zinc-200/75" />
                  <div className="h-3 w-1/2 rounded bg-zinc-100" />
                </div>
              </div>
              <div className="h-3.5 w-20 rounded bg-zinc-100" />
              <div className="h-5 w-20 rounded bg-zinc-100" />
              <div className="h-4 w-28 rounded bg-zinc-200/70" />
              <div className="h-3.5 w-10 rounded bg-zinc-100" />
              <div className="h-3.5 w-8 rounded bg-zinc-100" />
            </div>
          ))}
        </div>

        {/* Tarjetas compactas en móvil */}
        <div className="md:hidden divide-y divide-zinc-100">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-12 h-10 rounded bg-zinc-100 shrink-0" />
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="h-3.5 w-11/12 rounded bg-zinc-200/75" />
                    <div className="h-3 w-2/3 rounded bg-zinc-100" />
                  </div>
                </div>
                <div className="h-5 w-16 rounded bg-zinc-100 shrink-0" />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="h-4 w-28 rounded bg-zinc-200/70" />
                <div className="h-3 w-14 rounded bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}