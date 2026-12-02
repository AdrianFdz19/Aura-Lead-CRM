'use client';

import React, { useState } from 'react';
import {
  Building,
  MapPin,
  Sparkles,
  Camera,
  Trash2,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';

export default function AddPropertySplitDarkPreview({ onClose }) {
  const [form, setForm] = useState({
    title: '',
    operation: 'sale',
    propertyType: 'house',
    price: '',
    currency: 'MXN',
    address: '',
    neighborhood: '',
    city: '',
    bedrooms: '3',
    bathrooms: '2.5',
    areaSqm: '',
    highlights: '',
    description: '',
  });

  const [gallery, setGallery] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleGallery = (e) => {
    const files = Array.from(e.target.files || []);
    const next = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setGallery((prev) => [...prev, ...next]);
  };

  const removeGalleryItem = (index) => {
    setGallery((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Split Dark payload:', { ...form, gallery });
  };

  const completedCount = [
    form.title.trim(),
    form.price,
    form.neighborhood.trim() || form.city.trim(),
    form.areaSqm,
    gallery.length > 0,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-900">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 min-h-screen">
        {/* Columna izquierda: Formulario sobre lienzo claro */}
        <div className="lg:col-span-7 xl:col-span-8 p-6 sm:p-10 lg:p-12">
          <div className="flex items-center justify-between gap-4 pb-8 border-b border-zinc-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Catálogo de Inmuebles
              </p>
              <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950">
                Nueva propiedad
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-950 bg-white border border-zinc-200 rounded-full transition cursor-pointer"
                >
                  Cerrar
                </button>
              )}
              <button
                type="submit"
                form="split-dark-property-form"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-full transition cursor-pointer"
              >
                Crear propiedad
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <form
            id="split-dark-property-form"
            onSubmit={handleSubmit}
            className="mt-8 space-y-9"
          >
            {/* Operación + Título */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Información principal
                </span>

                <div className="inline-flex rounded-full bg-zinc-200/70 p-1">
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, operation: 'sale' }))}
                    className={`px-4 py-1 text-xs font-medium rounded-full transition cursor-pointer ${
                      form.operation === 'sale'
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Venta
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, operation: 'rent' }))}
                    className={`px-4 py-1 text-xs font-medium rounded-full transition cursor-pointer ${
                      form.operation === 'rent'
                        ? 'bg-zinc-950 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Renta
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Título comercial
                </label>
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Casa de autor con jardín maduro y doble altura"
                  className="w-full px-4 py-3 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Categoría
                  </label>
                  <select
                    name="propertyType"
                    value={form.propertyType}
                    onChange={handleChange}
                    className="w-full px-3.5 py-3 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition"
                  >
                    <option value="house">Casa</option>
                    <option value="apartment">Departamento</option>
                    <option value="penthouse">Penthouse</option>
                    <option value="land">Terreno</option>
                    <option value="commercial">Comercial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Precio
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="4,200,000"
                    className="w-full px-3.5 py-3 text-sm bg-white border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Divisa
                  </label>
                  <select
                    name="currency"
                    value={form.currency}
                    onChange={handleChange}
                    className="w-full px-3.5 py-3 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition"
                  >
                    <option value="MXN">MXN ($)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Ubicación */}
            <div className="space-y-4 pt-6 border-t border-zinc-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                <span>Ubicación</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Calle y número
                  </label>
                  <input
                    type="text"
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Circuito Presidentes #88"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Colonia
                  </label>
                  <input
                    type="text"
                    name="neighborhood"
                    value={form.neighborhood}
                    onChange={handleChange}
                    placeholder="Ánimas"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Ciudad
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Xalapa, Veracruz"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
              </div>
            </div>

            {/* Espacios y descripción */}
            <div className="space-y-4 pt-6 border-t border-zinc-200/80">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>Atributos y descripción</span>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Recámaras
                  </label>
                  <input
                    type="number"
                    name="bedrooms"
                    value={form.bedrooms}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Baños
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    name="bathrooms"
                    value={form.bathrooms}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Metros cuadrados (m²)
                  </label>
                  <input
                    type="number"
                    name="areaSqm"
                    value={form.areaSqm}
                    onChange={handleChange}
                    placeholder="210"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-200 rounded-xl tabular-nums focus:outline-none focus:border-emerald-700 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Descripción
                </label>
                <textarea
                  rows={4}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe distribución, acabados, iluminación, amenidades o entorno..."
                  className="w-full p-3.5 text-sm bg-white border border-zinc-200 rounded-xl focus:outline-none focus:border-emerald-700 transition resize-none"
                />
              </div>
            </div>

            {/* Imágenes */}
            <div className="space-y-4 pt-6 border-t border-zinc-200/80">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <Camera className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Multimedia</span>
                </div>
                <span className="text-xs text-zinc-500">
                  {gallery.length} {gallery.length === 1 ? 'imagen' : 'imágenes'}
                </span>
              </div>

              <label className="flex flex-col items-center justify-center p-6 bg-white border border-dashed border-zinc-300 hover:border-emerald-700 rounded-2xl cursor-pointer transition">
                <span className="text-sm font-medium text-zinc-800">
                  Agregar fotografías de la propiedad
                </span>
                <span className="text-xs text-zinc-400 mt-1">
                  La primera imagen se usará como portada
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleGallery}
                  className="hidden"
                />
              </label>

              {gallery.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                  {gallery.map((item, idx) => (
                    <div
                      key={idx}
                      className="relative group aspect-square rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100"
                    >
                      <img
                        src={item.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeGalleryItem(idx)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-zinc-950/80 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        </div>

        {/* Columna derecha: Panel oscuro de ficha en tiempo real */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-zinc-950 text-zinc-100 p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-6">
              <span className="uppercase tracking-[0.16em] font-semibold text-emerald-400">
                Vista previa
              </span>
              <span className="tabular-nums">
                {completedCount}/5 campos clave
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800">
              <div className="aspect-16/10 bg-zinc-800/70 relative flex items-center justify-center">
                {gallery[0] ? (
                  <img
                    src={gallery[0].url}
                    alt="Portada"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4">
                    <Building className="w-8 h-8 text-zinc-600 mx-auto mb-1.5" />
                    <p className="text-xs text-zinc-500">Sin imagen de portada</p>
                  </div>
                )}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-medium bg-zinc-950/85 text-emerald-400 border border-zinc-800">
                  {form.operation === 'sale' ? 'Venta' : 'Renta'}
                </span>
              </div>

              <div className="p-5">
                <p className="text-xl font-semibold text-white tabular-nums">
                  {form.price
                    ? `$${Number(form.price).toLocaleString('es-MX')} ${form.currency}`
                    : '—'}
                </p>
                <h2 className="mt-1.5 text-sm font-medium text-zinc-200 line-clamp-2">
                  {form.title || 'Título de la propiedad pendiente'}
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  {[form.neighborhood, form.city].filter(Boolean).join(', ') ||
                    'Colonia y ciudad'}
                </p>

                <div className="mt-4 pt-4 border-t border-zinc-800 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {form.bedrooms || '0'}
                    </p>
                    <p className="text-[11px] text-zinc-500">Recámaras</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {form.bathrooms || '0'}
                    </p>
                    <p className="text-[11px] text-zinc-500">Baños</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {form.areaSqm ? `${form.areaSqm} m²` : '—'}
                    </p>
                    <p className="text-[11px] text-zinc-500">Superficie</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-zinc-800/90 flex items-start gap-2.5 text-xs text-zinc-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Contraste claro en el área de captura para leer con comodidad y panel oscuro a un lado para inspeccionar la ficha antes de guardar.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}