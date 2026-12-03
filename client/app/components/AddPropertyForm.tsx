// components/properties/AddPropertyForm.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  DollarSign,
  Image as ImageIcon,
  MapPin,
  Percent,
  Plus,
  Upload,
  X,
} from "lucide-react";
import FormField from "@/components/ui/FormField";

type PropertyOperation = "SALE" | "RENT";
type PropertyType = "APARTMENT" | "HOUSE" | "LAND";
type PropertyStatus = "AVAILABLE" | "PENDING" | "OCCUPIED";
type Currency = "MXN" | "USD";

interface PhotoItem {
  id: string;
  name: string;
  previewUrl: string;
  file: File;
}

interface PropertyFormState {
  title: string;
  operation: PropertyOperation;
  propertyType: PropertyType;
  status: PropertyStatus;
  price: string;
  currency: Currency;
  commission: string;
  address: string;
  neighborhood: string;
  city: string;
  bedrooms: string;
  bathrooms: string;
  parking: string;
  areaSqm: string;
  description: string;
}

function parseNullableInt(val: string): number | null {
  if (val.trim() === "") return null;
  const parsed = Number.parseInt(val, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function parseNullableFloat(val: string): number | null {
  if (val.trim() === "") return null;
  const parsed = Number.parseFloat(val);
  return Number.isNaN(parsed) ? null : parsed;
}

export default function AddPropertyForm() {
  const router = useRouter();

  const [form, setForm] = useState<PropertyFormState>({
    title: "",
    operation: "SALE",
    propertyType: "APARTMENT",
    status: "AVAILABLE",
    price: "",
    currency: "MXN",
    commission: "5",
    address: "",
    neighborhood: "",
    city: "",
    bedrooms: "2",
    bathrooms: "2",
    parking: "1",
    areaSqm: "",
    description: "",
  });

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const photosRef = useRef<PhotoItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg(null);
  };

  const handlePhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const mapped: PhotoItem[] = files.map((file, idx) => ({
      id: `${file.name}-${file.lastModified}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      previewUrl: URL.createObjectURL(file),
      file,
    }));

    setPhotos((prev) => [...prev, ...mapped]);
    if (errorMsg) setErrorMsg(null);
    e.target.value = "";
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  async function uploadAllPhotos(items: PhotoItem[]): Promise<string[]> {
    const imageKeys: string[] = [];

    for (const item of items) {
      const signRes = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileType: item.file.type,
          folder: "properties",
        }),
      });

      if (!signRes.ok) {
        const errData = await signRes.json().catch(() => ({}));
        throw new Error(
          errData.error || `No se pudo generar la URL de subida para ${item.name}.`
        );
      }

      const { uploadUrl, fileKey } = await signRes.json();

      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": item.file.type,
        },
        body: item.file,
      });

      if (!putRes.ok) {
        throw new Error(`Error al subir ${item.name} a S3 (${putRes.status}).`);
      }

      imageKeys.push(fileKey);
    }

    return imageKeys;
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const numericPrice = Number.parseFloat(form.price);
    const numericCommission = parseNullableFloat(form.commission) ?? 0;

    if (!form.title.trim()) {
      setErrorMsg("El título de la propiedad es obligatorio.");
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setErrorMsg("Ingresa un precio válido.");
      return;
    }
    if (numericCommission < 0 || numericCommission > 100) {
      setErrorMsg("La comisión debe estar entre 0% y 100%.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      // 1. Subir fotos a S3 usando el mismo flujo /api/upload-url -> PUT
      const imageKeys = photos.length > 0 ? await uploadAllPhotos(photos) : [];

      // 2. Armar ubicación y payload normalizado en mayúsculas
      const locationParts = [
        form.address.trim(),
        form.neighborhood.trim(),
        form.city.trim(),
      ].filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        operation: form.operation,
        type: form.propertyType,
        status: form.status,
        price: numericPrice,
        currency: form.currency,
        commission: numericCommission,
        location: locationParts.join(", ") || "Sin ubicación especificada",
        bedrooms: parseNullableInt(form.bedrooms),
        bathrooms: parseNullableFloat(form.bathrooms),
        parking: parseNullableInt(form.parking),
        areaSqm: parseNullableFloat(form.areaSqm),
        images: imageKeys,
        metadata: {
          address: form.address.trim() || null,
          neighborhood: form.neighborhood.trim() || null,
          city: form.city.trim() || null,
        },
      };

      // 3. Crear propiedad en el backend
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo guardar la propiedad.");
        return;
      }

      router.push("/properties");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al guardar la propiedad."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewLocation =
    [form.neighborhood.trim(), form.city.trim()].filter(Boolean).join(", ") ||
    "—";

  const parsedPrice = Number.parseFloat(form.price);
  const parsedCommission = Number.parseFloat(form.commission);
  const estimatedCommissionAmount =
    Number.isFinite(parsedPrice) &&
    parsedPrice > 0 &&
    Number.isFinite(parsedCommission) &&
    parsedCommission > 0
      ? (parsedPrice * parsedCommission) / 100
      : null;

  return (
    <div className="max-w-7xl mx-auto pb-6 sm:pb-0">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/properties"
            aria-label="Volver a propiedades"
            className="p-1.5 rounded-md bg-white border border-zinc-200/90 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
              Nueva propiedad
            </h1>
            <p className="text-xs text-zinc-500">
              Agrega un inmueble al inventario.
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <Link
            href="/properties"
            className="w-full sm:w-auto inline-flex items-center justify-center px-3.5 py-2 sm:py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300/90 rounded-md hover:bg-zinc-50 transition text-center"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            form="property-form"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-1.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 rounded-md transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isSubmitting ? "Guardando..." : "Guardar propiedad"}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 px-4 py-3 rounded-md bg-red-50 border border-red-200 text-xs font-medium text-red-800"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          id="property-form"
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] divide-y divide-zinc-200/80"
        >
          {/* Esenciales */}
          <section className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-zinc-900">
                Información esencial
              </h2>
              <div className="inline-flex p-0.5 bg-zinc-100 border border-zinc-200/80 rounded-md">
                {(
                  [
                    { id: "SALE", label: "Venta" },
                    { id: "RENT", label: "Renta" },
                  ] as const
                ).map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, operation: op.id }))}
                    className={`px-3 py-1 text-xs font-medium rounded-[5px] transition cursor-pointer ${
                      form.operation === op.id
                        ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>

            <FormField
              id="title"
              label="Título"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Ej. Departamento 3 recámaras — Torre Ánimas, 145 m²"
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <FormField
                id="propertyType"
                label="Tipo"
                name="propertyType"
                as="select"
                value={form.propertyType}
                onChange={handleChange}
                options={[
                  { value: "APARTMENT", label: "Departamento" },
                  { value: "HOUSE", label: "Casa" },
                  { value: "LAND", label: "Terreno" },
                ]}
              />

              <FormField
                id="status"
                label="Estatus"
                name="status"
                as="select"
                value={form.status}
                onChange={handleChange}
                options={[
                  { value: "AVAILABLE", label: "Disponible" },
                  { value: "PENDING", label: "Apartada" },
                  { value: "OCCUPIED", label: "Ocupada" },
                ]}
              />

              <FormField
                id="price"
                label="Precio"
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                placeholder="2,450,000"
                prefix={<DollarSign className="w-3.5 h-3.5" />}
                required
              />

              <FormField
                id="currency"
                label="Moneda"
                name="currency"
                as="select"
                value={form.currency}
                onChange={handleChange}
                options={[
                  { value: "MXN", label: "MXN" },
                  { value: "USD", label: "USD" },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                id="commission"
                label="Comisión (%)"
                name="commission"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={form.commission}
                onChange={handleChange}
                placeholder="5"
                prefix={<Percent className="w-3.5 h-3.5" />}
              />
            </div>
          </section>

          {/* Ubicación */}
          <section className="p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">Ubicación</h2>
            <FormField
              id="address"
              label="Calle y número"
              name="address"
              value={form.address}
              onChange={handleChange}
              placeholder="Av. Araucarias #214, Int. 4"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField
                id="neighborhood"
                label="Colonia / Fraccionamiento"
                name="neighborhood"
                value={form.neighborhood}
                onChange={handleChange}
                placeholder="Indeco Ánimas"
              />
              <FormField
                id="city"
                label="Ciudad"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="Xalapa, Ver."
              />
            </div>
          </section>

          {/* Dimensiones y descripción */}
          <section className="p-5 sm:p-6 space-y-4">
            <h2 className="text-sm font-semibold text-zinc-900">
              Dimensiones y descripción
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <FormField
                id="bedrooms"
                label="Recámaras"
                name="bedrooms"
                type="number"
                value={form.bedrooms}
                onChange={handleChange}
                compact
              />
              <FormField
                id="bathrooms"
                label="Baños"
                name="bathrooms"
                type="number"
                step="0.5"
                value={form.bathrooms}
                onChange={handleChange}
                compact
              />
              <FormField
                id="parking"
                label="Cajones auto"
                name="parking"
                type="number"
                value={form.parking}
                onChange={handleChange}
                compact
              />
              <FormField
                id="areaSqm"
                label="Superficie (m²)"
                name="areaSqm"
                type="number"
                step="0.01"
                value={form.areaSqm}
                onChange={handleChange}
                placeholder="0"
                compact
              />
            </div>

            <FormField
              id="description"
              label="Descripción comercial"
              name="description"
              as="textarea"
              rows={3}
              value={form.description}
              onChange={handleChange}
              placeholder="Acabados, iluminación natural, amenidades o cercanía..."
            />
          </section>

          {/* Galería */}
          <section className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-zinc-900">Galería</h2>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300/90 rounded-md hover:bg-zinc-50 transition cursor-pointer">
                <Plus className="w-3.5 h-3.5 text-zinc-500" />
                <span>Agregar fotos</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotos}
                  className="hidden"
                />
              </label>
            </div>

            {photos.length === 0 ? (
              <label className="flex flex-col items-center justify-center py-7 px-4 border border-dashed border-zinc-300 hover:border-zinc-400 rounded-md bg-zinc-50/50 cursor-pointer transition">
                <Upload className="w-4 h-4 text-zinc-400 mb-1.5" />
                <span className="text-xs font-medium text-zinc-700">
                  Haz clic para subir imágenes
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handlePhotos}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group aspect-square rounded-md overflow-hidden border border-zinc-200 bg-zinc-100"
                  >
                    <img
                      src={photo.previewUrl}
                      alt={photo.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      aria-label={`Quitar ${photo.name}`}
                      className="absolute top-1 right-1 p-1 rounded bg-zinc-900/80 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Acciones al pie en móvil */}
          <div className="flex sm:hidden flex-col gap-2 p-5 bg-zinc-50/70 rounded-b-lg">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 rounded-md transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isSubmitting ? "Guardando..." : "Guardar propiedad"}</span>
            </button>
            <Link
              href="/properties"
              className="w-full inline-flex items-center justify-center px-3.5 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-300/90 rounded-md hover:bg-zinc-50 transition text-center"
            >
              Cancelar
            </Link>
          </div>
        </form>

        {/* Vista previa lateral */}
        <aside className="lg:col-span-4 lg:sticky lg:top-4">
          <div className="bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-500">
                Vista previa en catálogo
              </span>
              <span className="px-2 py-0.5 text-[11px] font-medium bg-zinc-100 text-zinc-700 rounded border border-zinc-200/70">
                {form.operation === "SALE" ? "Venta" : "Renta"}
              </span>
            </div>

            <div className="p-3">
              <div className="aspect-16/10 rounded-md overflow-hidden bg-zinc-100 border border-zinc-200/70 flex items-center justify-center">
                {photos[0] ? (
                  <img
                    src={photos[0].previewUrl}
                    alt="Vista previa"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center text-zinc-400">
                    <ImageIcon className="w-6 h-6 mb-1 stroke-[1.5]" />
                    <span className="text-[11px]">Sin imagen de portada</span>
                  </div>
                )}
              </div>

              <div className="mt-3.5 space-y-1">
                <h3 className="text-sm font-medium text-zinc-800 line-clamp-2">
                  {form.title || "Título de la propiedad sin definir"}
                </h3>
                <p className="text-lg font-bold tracking-tight tabular-nums text-zinc-950">
                  {form.price
                    ? `$${Number(form.price).toLocaleString("es-MX")} ${form.currency}`
                    : "$0.00 MXN"}
                </p>
                {estimatedCommissionAmount !== null && (
                  <p className="text-[11px] text-zinc-500 tabular-nums">
                    Comisión ({parsedCommission}%): ≈ $
                    {estimatedCommissionAmount.toLocaleString("es-MX", {
                      maximumFractionDigits: 0,
                    })}{" "}
                    {form.currency}
                  </p>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-500">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Ubicación</span>
                  </span>
                  <span className="font-medium text-zinc-700 truncate max-w-[180px]">
                    {previewLocation}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Distribución</span>
                  </span>
                  <span className="font-medium text-zinc-700 tabular-nums">
                    {form.bedrooms || 0} rec · {form.bathrooms || 0} baños ·{" "}
                    {form.areaSqm ? `${form.areaSqm} m²` : "— m²"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}