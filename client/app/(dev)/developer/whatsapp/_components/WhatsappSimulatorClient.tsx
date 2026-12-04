"use client";

import { useState } from "react";
import {
  Send,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Radio,
  Building2,
} from "lucide-react";
import inboundPreset from "@/lib/dev/whatsapp-contracts/inbound-message.json";
import statusPreset from "@/lib/dev/whatsapp-contracts/status-update.json";

interface TenantOption {
  id: string;
  name: string;
  slug: string;
  whatsappConfig: {
    phoneNumberId: string;
    wabaId: string;
    phoneNumber: string;
  } | null;
}

interface SimulationResult {
  status: number;
  ok: boolean;
  durationMs: number;
  data: unknown;
}

function applyTenantIds(
  rawJson: string,
  phoneNumberId?: string | null,
  wabaId?: string | null
): string {
  try {
    const parsed = JSON.parse(rawJson);
    const entry = parsed?.entry?.[0];
    const value = entry?.changes?.[0]?.value;

    if (wabaId && entry) {
      entry.id = wabaId;
    }
    if (phoneNumberId && value?.metadata) {
      value.metadata.phone_number_id = phoneNumberId;
    }

    return JSON.stringify(parsed, null, 2);
  } catch {
    return rawJson;
  }
}

export default function WhatsappSimulatorClient({
  tenants,
}: {
  tenants: TenantOption[];
}) {
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    tenants[0]?.id || ""
  );
  const [activePreset, setActivePreset] = useState<
    "inbound" | "delivered" | "read"
  >("inbound");
  const [payloadText, setPayloadText] = useState<string>(() =>
    applyTenantIds(
      JSON.stringify(inboundPreset, null, 2),
      tenants[0]?.whatsappConfig?.phoneNumberId,
      tenants[0]?.whatsappConfig?.wabaId
    )
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);

  const selectedTenant = tenants.find((t) => t.id === selectedTenantId) || null;

  const loadPreset = (type: "inbound" | "delivered" | "read") => {
    setActivePreset(type);
    setJsonError(null);

    let baseObj: Record<string, unknown>;
    if (type === "inbound") {
      baseObj = structuredClone(inboundPreset);
    } else {
      baseObj = structuredClone(statusPreset);
      const statusItem = (baseObj as any)?.entry?.[0]?.changes?.[0]?.value
        ?.statuses?.[0];
      if (statusItem) {
        statusItem.status = type;
      }
    }

    const formatted = applyTenantIds(
      JSON.stringify(baseObj, null, 2),
      selectedTenant?.whatsappConfig?.phoneNumberId,
      selectedTenant?.whatsappConfig?.wabaId
    );
    setPayloadText(formatted);
  };

  const handleTenantChange = (tenantId: string) => {
    setSelectedTenantId(tenantId);
    const tenant = tenants.find((t) => t.id === tenantId);
    if (tenant?.whatsappConfig) {
      setPayloadText((prev) =>
        applyTenantIds(
          prev,
          tenant.whatsappConfig?.phoneNumberId,
          tenant.whatsappConfig?.wabaId
        )
      );
    }
  };

  const handleRandomizeMessageId = () => {
    try {
      const parsed = JSON.parse(payloadText);
      const nextId = `wamid.dev_${Date.now()}`;
      const value = parsed?.entry?.[0]?.changes?.[0]?.value;

      if (value?.messages?.[0]) {
        value.messages[0].id = nextId;
        value.messages[0].timestamp = String(Math.floor(Date.now() / 1000));
      }
      if (value?.statuses?.[0]) {
        value.statuses[0].id = nextId;
        value.statuses[0].timestamp = String(Math.floor(Date.now() / 1000));
      }

      setJsonError(null);
      setPayloadText(JSON.stringify(parsed, null, 2));
    } catch {
      setJsonError("El JSON actual no es válido para actualizar el ID.");
    }
  };

  const handleSendSimulation = async () => {
    setJsonError(null);
    let parsedBody: unknown;

    try {
      parsedBody = JSON.parse(payloadText);
    } catch {
      setJsonError("JSON inválido: revisa comas, comillas o llaves antes de enviar.");
      return;
    }

    setIsSending(true);
    const startedAt = performance.now();

    try {
      const res = await fetch("/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsedBody),
      });

      const durationMs = Math.round(performance.now() - startedAt);
      const data = await res.json().catch(() => ({}));

      setResult({
        status: res.status,
        ok: res.ok,
        durationMs,
        data,
      });
    } catch (err) {
      const durationMs = Math.round(performance.now() - startedAt);
      setResult({
        status: 500,
        ok: false,
        durationMs,
        data: { error: err instanceof Error ? err.message : "Error de red" },
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50/70 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Cabecera */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 mb-1.5">
              <span>DEV PLAYGROUND • SOLO DESARROLLO</span>
            </div>
            <h1 className="text-xl font-bold text-zinc-900 tracking-tight">
              WhatsApp Webhook Simulator
            </h1>
            <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
              Simula payloads estilo Meta Cloud API hacia{" "}
              <code className="font-mono text-zinc-700 bg-zinc-100 px-1.5 py-0.5 rounded">
                /api/webhooks/whatsapp
              </code>{" "}
              para inspeccionar persistencia y eventos Pusher.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSendSimulation}
            disabled={isSending}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white shadow-2xs transition cursor-pointer shrink-0 active:scale-[0.99]"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? "Enviando..." : "Simular Webhook"}</span>
          </button>
        </div>

        {/* Selector de Tenant + Presets */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-3">
            <label
              htmlFor="tenant-select"
              className="flex items-center gap-2 text-xs font-semibold text-zinc-800"
            >
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Tenant destino (inyecta phone_number_id en metadata)</span>
            </label>

            <select
              id="tenant-select"
              value={selectedTenantId}
              onChange={(e) => handleTenantChange(e.target.value)}
              className="w-full bg-white border border-zinc-200/90 rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] text-zinc-900 focus:outline-none focus:border-blue-500 transition"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug}) — phone_number_id:{" "}
                  {t.whatsappConfig?.phoneNumberId || "Sin configurar"}
                </option>
              ))}
            </select>

            {selectedTenant && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                <span>
                  Tenant ID:{" "}
                  <strong className="font-mono text-zinc-700">
                    {selectedTenant.id}
                  </strong>
                </span>
                <span>
                  Canal Pusher:{" "}
                  <strong className="font-mono text-blue-700">
                    tenant-{selectedTenant.id}
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] space-y-3">
            <p className="text-xs font-semibold text-zinc-800">
              Presets de evento
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => loadPreset("inbound")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  activePreset === "inbound"
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80"
                }`}
              >
                Mensaje entrante
              </button>
              <button
                type="button"
                onClick={() => loadPreset("delivered")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  activePreset === "delivered"
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80"
                }`}
              >
                Status: delivered
              </button>
              <button
                type="button"
                onClick={() => loadPreset("read")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  activePreset === "read"
                    ? "bg-blue-600 text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80"
                }`}
              >
                Status: read
              </button>
            </div>
          </div>
        </div>

        {/* Editor JSON + Respuesta */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900">
                Payload JSON (Editable)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRandomizeMessageId}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 text-zinc-700 border border-zinc-200/80 hover:bg-slate-100 transition cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-blue-600" />
                  <span>Nuevo wamid</span>
                </button>
                <button
                  type="button"
                  onClick={() => loadPreset(activePreset)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 text-zinc-700 border border-zinc-200/80 hover:bg-slate-100 transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3 text-slate-500" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {jsonError && (
              <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{jsonError}</span>
              </div>
            )}

            <textarea
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              spellCheck={false}
              rows={22}
              className="w-full flex-1 p-4 font-mono text-xs leading-relaxed text-zinc-800 bg-zinc-50/40 focus:outline-none focus:bg-white transition resize-y"
            />
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900">
                Respuesta del Endpoint
              </span>

              {result && (
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      result.ok
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {result.ok ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertCircle className="w-3 h-3" />
                    )}
                    <span>HTTP {result.status}</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {result.durationMs}ms
                  </span>
                </div>
              )}
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
              <pre className="w-full flex-1 p-4 rounded-xl bg-zinc-950 text-zinc-100 font-mono text-xs leading-relaxed overflow-auto max-h-[420px]">
                {result
                  ? JSON.stringify(result.data, null, 2)
                  : "// Aún no se ha enviado ninguna simulación.\n// Selecciona un preset, ajusta datos si quieres y haz clic en 'Simular Webhook'."}
              </pre>

              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 text-xs text-zinc-700 flex items-start gap-2.5">
                <Radio className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-zinc-900">
                    Eventos en tiempo real (Pusher)
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Si el webhook persiste un mensaje nuevo, emite{" "}
                    <code className="font-mono text-blue-700">new-message</code>;
                    si procesa un estado, emite{" "}
                    <code className="font-mono text-blue-700">
                      message-status-update
                    </code>{" "}
                    en el canal de tu tenant.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}