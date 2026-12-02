'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Upload,
  X,
  Home,
  DollarSign,
  MapPin,
  Layers,
  Image as ImageIcon,
  Plus,
  Building2,
} from 'lucide-react';

const SECTIONS = [
  { id: 'all', label: 'Todo el formulario' },
  { id: 'basics', label: 'Esenciales', icon: Home },
  { id: 'location', label: 'Ubicación', icon: MapPin },
  { id: 'specs', label: 'Detalles', icon: Layers },
  { id: 'media', label: 'Galería', icon: Upload },
];

export default function AddPropertyDesktopCleanPreview({ onClose }) {
  const [activeTab, setActiveTab] = useState('all');
  const [form, setForm] = useState({
    title: '',
    operation: 'sale',
    propertyType: 'apartment',
    price: '',
    currency: 'MXN',
    address: '',
    neighborhood: '',
    city: '',
    bedrooms: '2',
    bathrooms: '2',
    parking: '1',
    areaSqm: '',
    description: '',
    status: 'available',
  });
  const [photos, setPhotos] = useState([]);
  const photosRef = useRef([]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotos = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const mapped = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));

    setPhotos((prev) => [...prev, ...mapped]);
    e.target.value = '';
  };

  const removePhoto = (index) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Payload:', { ...form, photos });
  };

  const showSection = (id) => activeTab === 'all' || activeTab === id;

  return (
    <div className="min-h-screen bg-[#F2F3F5] text-zinc-900">
      <header className="sticky top-0 z-10 bg-white border-b border-zinc-200/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="text-zinc-400">Properties</span>
            <span className="text-zinc-300">/</span>
            <span className="font-semibold text-zinc-900">Nueva propiedad</span>
          </div>

          <div className="flex items-center gap-2.5">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300/90 rounded-md shadow-[0_1px_1px_rgba(0,0,0,0.04)] hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer"
              >
                Descartar
              </button>
            )}
            <button
              type="submit"
              form="clean-desktop-property-form"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 rounded-md shadow-[0_1px_2px_rgba(0,0,0,0.12)] transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Guardar propiedad</span>
            </button>
          </div>
        </div>

        <nav
          aria-label="Secciones del formulario"
          className="max-w-7xl mx-auto px-6 flex items-center gap-5 border-t border-zinc-100 overflow-x-auto"
        >
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveTab(sec.id)}
                className={`py-2.5 text-xs font-medium inline-flex items-center gap-1.5 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-zinc-900 text-zinc-900'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            id="clean-desktop-property-form"
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] divide-y divide-zinc-200/80"
          >
            {showSection('basics') && (
              <section className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Información esencial
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Título comercial, operación, estado y precio base.
                    </p>
                  </div>

                  <div className="inline-flex p-0.5 bg-zinc-100 border border-zinc-200/80 rounded-md">
                    {[
                      { id: 'sale', label: 'Venta' },
                      { id: 'rent', label: 'Renta' },
                    ].map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, operation: op.id }))}
                        className={`px-3 py-1 text-xs font-medium rounded-[5px] transition cursor-pointer ${
                          form.operation === op.id
                            ? 'bg-white text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                            : 'text-zinc-500 hover:text-zinc-800'
                        }`}
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-md">
                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <label
                      htmlFor="prop-title"
                      className="text-xs font-medium text-zinc-600 sm:w-40 shrink-0"
                    >
                      Título
                    </label>
                    <input
                      id="prop-title"
                      type="text"
                      name="title"
                      value={form.title}
                      onChange={handleChange}
                      placeholder="Ej. Departamento 3 recámaras — Torre Ánimas, 145 m²"
                      className="flex-1 text-sm text-zinc-900 placeholder:text-zinc-400 bg-transparent focus:outline-none"
                      required
                    />
                  </div>

                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <span className="text-xs font-medium text-zinc-600 sm:w-40 shrink-0">
                      Tipo y estatus
                    </span>
                    <div className="flex-1 flex flex-wrap gap-2">
                      <select
                        aria-label="Tipo de propiedad"
                        name="propertyType"
                        value={form.propertyType}
                        onChange={handleChange}
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-800 shadow-[0_1px_1px_rgba(0,0,0,0.03)] focus:outline-none focus:border-zinc-400"
                      >
                        <option value="apartment">Departamento</option>
                        <option value="house">Casa</option>
                        <option value="land">Terreno</option>
                        <option value="commercial">Local comercial</option>
                      </select>

                      <select
                        aria-label="Estatus de la propiedad"
                        name="status"
                        value={form.status}
                        onChange={handleChange}
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-800 shadow-[0_1px_1px_rgba(0,0,0,0.03)] focus:outline-none focus:border-zinc-400"
                      >
                        <option value="available">Disponible</option>
                        <option value="reserved">Reservada</option>
                        <option value="draft">Borrador</option>
                      </select>
                    </div>
                  </div>

                  <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                    <label
                      htmlFor="prop-price"
                      className="text-xs font-medium text-zinc-600 sm:w-40 shrink-0"
                    >
                      Precio
                    </label>
                    <div className="flex-1 flex items-center gap-2">
                      <div className="relative flex-1 max-w-xs">
                        <DollarSign className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="prop-price"
                          type="number"
                          name="price"
                          value={form.price}
                          onChange={handleChange}
                          placeholder="2,450,000"
                          className="w-full pl-8 pr-3 py-1.5 text-sm tabular-nums bg-zinc-50/70 border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-zinc-400"
                        />
                      </div>
                      <select
                        aria-label="Moneda"
                        name="currency"
                        value={form.currency}
                        onChange={handleChange}
                        className="px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-200 rounded-md text-zinc-700 shadow-[0_1px_1px_rgba(0,0,0,0.03)] focus:outline-none focus:border-zinc-400"
                      >
                        <option value="MXN">MXN</option>
                        <option value="USD">USD</option>
                      </select>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {showSection('location') && (
              <section className="p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">Ubicación</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Dirección exacta y zona para búsqueda rápida en el catálogo.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prop-address"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Calle y número
                    </label>
                    <input
                      id="prop-address"
                      type="text"
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="Av. Araucarias #214, Int. 4"
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-neighborhood"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Colonia / Fraccionamiento
                    </label>
                    <input
                      id="prop-neighborhood"
                      type="text"
                      name="neighborhood"
                      value={form.neighborhood}
                      onChange={handleChange}
                      placeholder="Indeco Ánimas"
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prop-city"
                      className="block text-xs font-medium text-zinc-700 mb-1.5"
                    >
                      Ciudad
                    </label>
                    <input
                      id="prop-city"
                      type="text"
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="Xalapa, Ver."
                      className="w-full px-3 py-2 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition"
                    />
                  </div>
                </div>
              </section>
            )}

            {showSection('specs') && (
              <section className="p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Dimensiones y descripción
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Distribución del inmueble y notas comerciales.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'spec-bedrooms', label: 'Recámaras', name: 'bedrooms', val: form.bedrooms },
                    { id: 'spec-bathrooms', label: 'Baños', name: 'bathrooms', val: form.bathrooms },
                    { id: 'spec-parking', label: 'Cajones auto', name: 'parking', val: form.parking },
                    { id: 'spec-area', label: 'Superficie (m²)', name: 'areaSqm', val: form.areaSqm },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="px-3.5 py-2.5 border border-zinc-200 rounded-md bg-zinc-50/60 focus-within:bg-white focus-within:border-zinc-400 transition"
                    >
                      <label
                        htmlFor={item.id}
                        className="block text-[11px] font-medium text-zinc-500"
                      >
                        {item.label}
                      </label>
                      <input
                        id={item.id}
                        type="number"
                        step={item.name === 'bathrooms' ? '0.5' : '1'}
                        name={item.name}
                        value={item.val}
                        onChange={handleChange}
                        placeholder="0"
                        className="mt-1 w-full bg-transparent text-base font-semibold tabular-nums text-zinc-900 focus:outline-none"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label
                    htmlFor="prop-description"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Descripción comercial
                  </label>
                  <textarea
                    id="prop-description"
                    rows={3}
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Acabados, iluminación natural, amenidades o cercanía a puntos clave..."
                    className="w-full p-3 text-sm bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-400 transition resize-none"
                  />
                </div>
              </section>
            )}

            {showSection('media') && (
              <section className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Galería multimedia
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      La primera foto funcionará como portada en la vista previa.
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300/90 rounded-md shadow-[0_1px_1px_rgba(0,0,0,0.04)] hover:bg-zinc-50 transition cursor-pointer">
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
                  <label className="flex flex-col items-center justify-center py-8 px-4 border border-dashed border-zinc-300 hover:border-zinc-400 rounded-md bg-zinc-50/50 cursor-pointer transition">
                    <Upload className="w-4 h-4 text-zinc-400 mb-1.5" />
                    <span className="text-xs font-medium text-zinc-700">
                      Haz clic para subir imágenes
                    </span>
                    <span className="text-[11px] text-zinc-400 mt-0.5">
                      JPG, PNG o WebP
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
                    {photos.map((photo, i) => (
                      <div
                        key={`${photo.name}-${i}`}
                        className="relative group aspect-square rounded-md overflow-hidden border border-zinc-200 bg-zinc-100"
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="w-full h-full object-cover"
                        />
                        {i === 0 && (
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-[10px] font-medium bg-zinc-900/80 text-white rounded">
                            Portada
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(i)}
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
            )}
          </form>

          <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
            <div className="bg-white rounded-lg border border-zinc-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500">
                  Vista previa en catálogo
                </span>
                <span className="px-2 py-0.5 text-[11px] font-medium bg-zinc-100 text-zinc-700 rounded border border-zinc-200/70">
                  {form.operation === 'sale' ? 'Venta' : 'Renta'}
                </span>
              </div>

              <div className="p-3">
                <div className="aspect-16/10 rounded-md overflow-hidden bg-zinc-100 border border-zinc-200/70 flex items-center justify-center">
                  {photos[0] ? (
                    <img
                      src={photos[0].url}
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

                {photos.length > 1 && (
                  <div className="grid grid-cols-4 gap-1.5 mt-1.5">
                    {photos.slice(1, 5).map((p, idx) => (
                      <div
                        key={`${p.name}-${idx}`}
                        className="aspect-4/3 rounded overflow-hidden border border-zinc-200/70 bg-zinc-100"
                      >
                        <img
                          src={p.url}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3.5 space-y-1.5">
                  <h3 className="text-sm font-medium text-zinc-800 leading-snug line-clamp-2">
                    {form.title || 'Título de la propiedad sin definir'}
                  </h3>

                  <p className="text-lg font-bold tracking-tight tabular-nums text-zinc-950">
                    {form.price
                      ? `$${Number(form.price).toLocaleString('es-MX')} ${form.currency}`
                      : '$0.00 MXN'}
                  </p>
                </div>

                <div className="mt-3 pt-3 border-t border-zinc-100 space-y-1.5 text-xs text-zinc-500">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Ubicación</span>
                    </span>
                    <span className="font-medium text-zinc-700 truncate max-w-[180px]">
                      {[form.neighborhood, form.city].filter(Boolean).join(', ') || '—'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Distribución</span>
                    </span>
                    <span className="font-medium text-zinc-700 tabular-nums">
                      {form.bedrooms || 0} rec · {form.bathrooms || 0} baños ·{' '}
                      {form.areaSqm ? `${form.areaSqm} m²` : '— m²'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
} 