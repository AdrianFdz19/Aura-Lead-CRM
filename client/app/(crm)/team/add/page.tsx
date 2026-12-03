"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Link from "next/link";
import {
    ArrowLeft,
    Image as ImageIcon,
    Info,
    Loader2,
    UserPlus,
    X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { TeamUser } from "@/app/types/user";

type FieldErrorKey = "name" | "email" | "phone";

export default function NewAgentPage() {
    const router = useRouter();
    const currentUser = useStore((state) => state.currentUser);
    const addAgent = useStore((state) => state.addAgent);
    const updateAgent = useStore((state) => state.updateAgent);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [role, setRole] = useState<"Sales Agent" | "Admin">("Sales Agent");
    const [status, setStatus] = useState<"Active" | "Inactive">("Active");

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const { showToast } = useToast();

    const [fieldErrors, setFieldErrors] = useState<
        Partial<Record<FieldErrorKey, string>>
    >({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusText, setStatusText] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const clearFieldError = (field: FieldErrorKey) => {
        setFieldErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleClearImage = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl(null);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setErrorMsg(null);
        setFieldErrors({});
        setStatusText("Creando cuenta del agente...");
        setIsSubmitting(true);

        try {
            const agentData = {
                name: name.trim(),
                email: email.trim(),
                phone: phone.trim() || null,
                role,
                status,
            };

            const res = await fetch("/api/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ agentData }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                if (data?.field && ["name", "email", "phone"].includes(data.field)) {
                    const key = data.field as FieldErrorKey;
                    setFieldErrors({ [key]: data.error });
                    setErrorMsg(data.error);
                } else {
                    setErrorMsg(data.error || "No se pudo registrar al nuevo agente.");
                }
                setStatusText(null);
                setIsSubmitting(false);
                return;
            }

            const newUserData: TeamUser = data;
            addAgent(newUserData);

            if (selectedFile && newUserData.id) {
                setStatusText("Subiendo foto de perfil...");

                const uploadRes = await fetch("/api/upload-url", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fileType: selectedFile.type,
                        folder: `users/avatars/${newUserData.id}`,
                    }),
                });

                if (uploadRes.ok) {
                    const { uploadUrl, fileKey } = await uploadRes.json();

                    const putRes = await fetch(uploadUrl, {
                        method: "PUT",
                        headers: {
                            "Content-Type": selectedFile.type,
                        },
                        body: selectedFile,
                    });

                    if (putRes.ok) {
                        const patchRes = await fetch(`/api/users/${newUserData.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ avatar: fileKey }),
                        });

                        if (patchRes.ok) {
                            const patchData = await patchRes.json();
                            if (patchData?.user) {
                                updateAgent(patchData.user);
                            }
                        }
                    }
                }
            }

            showToast({
                variant: "success",
                message: "Agente agregado al equipo.",
            });
            router.push("/team");
            router.refresh();
        } catch (error) {
            console.error("Error al crear agente:", error);
            setErrorMsg("Ocurrió un error inesperado al guardar el agente.");
            setStatusText(null);
            setIsSubmitting(false);
        }
    };

    if (currentUser && currentUser.role !== "ADMIN") {
        return (
            <div className="w-full max-w-2xl mx-auto space-y-6 pb-8">
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-6 space-y-3">
                    <h1 className="text-lg font-bold text-zinc-900">Acceso restringido</h1>
                    <p className="text-xs sm:text-[13px] text-slate-500">
                        Solo los administradores pueden registrar nuevos miembros en el equipo.
                    </p>
                    <div className="pt-2">
                        <Link
                            href="/team"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200/90 rounded-xl hover:bg-zinc-50 transition"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Volver al equipo</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full max-w-3xl mx-auto space-y-6 pb-8">
            {/* Encabezado con botón circular de regreso */}
            <div className="flex items-center gap-3.5">
                <Link
                    href="/team"
                    aria-label="Volver a Gestión de Equipo"
                    title="Volver a Gestión de Equipo"
                    className="w-9 h-9 rounded-full bg-white border border-zinc-200/90 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-50 flex items-center justify-center shadow-2xs transition shrink-0"
                >
                    <ArrowLeft className="w-4 h-4 stroke-[2]" />
                </Link>

                <div>
                    <h1 className="text-xl font-bold tracking-tight text-zinc-900">
                        Agregar nuevo agente
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
                        Registra un integrante del equipo y habilita su acceso al CRM.
                    </p>
                </div>
            </div>

            {errorMsg && (
                <div
                    role="alert"
                    className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-800"
                >
                    {errorMsg}
                </div>
            )}

            {/* Formulario principal */}
            <form
                onSubmit={handleSubmit}
                className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden"
            >
                <div className="p-5 sm:p-6 space-y-6">
                    {/* Foto de perfil */}
                    <div className="bg-slate-50/90 border border-slate-100 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative w-20 h-20 rounded-full bg-white border-2 border-dashed border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="Vista previa del avatar"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <ImageIcon className="w-7 h-7 stroke-[1.75]" />
                                </div>
                            )}
                        </div>

                        <div className="flex-1 w-full text-center sm:text-left space-y-1">
                            <p className="text-xs font-bold text-zinc-900">
                                Foto de perfil del agente
                            </p>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                                Formatos JPG, PNG o WEBP. Se mostrará en su perfil y en las
                                tarjetas de propiedades.
                            </p>
                            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center sm:justify-start gap-2">
                                <label className="cursor-pointer w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition">
                                    <span>{selectedFile ? "Cambiar foto" : "Subir foto"}</span>
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        disabled={isSubmitting}
                                    />
                                </label>

                                {selectedFile && (
                                    <button
                                        type="button"
                                        onClick={handleClearImage}
                                        disabled={isSubmitting}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Quitar</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Datos personales */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label
                                htmlFor="agent-name"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Nombre completo <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="agent-name"
                                name="name"
                                type="text"
                                required
                                value={name}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    clearFieldError("name");
                                }}
                                placeholder="Ej. Valeria Mendoza"
                                disabled={isSubmitting}
                                className={`w-full px-3.5 py-2.5 text-xs sm:text-[13px] bg-white border rounded-xl text-zinc-900 placeholder:text-slate-400 focus:outline-none transition ${fieldErrors.name
                                        ? "border-red-400 focus:border-red-500 bg-red-50/30"
                                        : "border-zinc-200/90 focus:border-blue-500"
                                    }`}
                            />
                            {fieldErrors.name && (
                                <p className="mt-1.5 text-xs font-medium text-red-600">
                                    {fieldErrors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="agent-email"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Correo electrónico <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="agent-email"
                                name="email"
                                type="email"
                                required
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    clearFieldError("email");
                                }}
                                placeholder="valeria@inmobiliaria.com"
                                disabled={isSubmitting}
                                className={`w-full px-3.5 py-2.5 text-xs sm:text-[13px] bg-white border rounded-xl text-zinc-900 placeholder:text-slate-400 focus:outline-none transition ${fieldErrors.email
                                        ? "border-red-400 focus:border-red-500 bg-red-50/30"
                                        : "border-zinc-200/90 focus:border-blue-500"
                                    }`}
                            />
                            {fieldErrors.email && (
                                <p className="mt-1.5 text-xs font-medium text-red-600">
                                    {fieldErrors.email}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="agent-phone"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Teléfono
                            </label>
                            <input
                                id="agent-phone"
                                name="phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => {
                                    setPhone(e.target.value);
                                    clearFieldError("phone");
                                }}
                                placeholder="+52 228 123 4567"
                                disabled={isSubmitting}
                                className={`w-full px-3.5 py-2.5 text-xs sm:text-[13px] bg-white border rounded-xl text-zinc-900 placeholder:text-slate-400 focus:outline-none transition tabular-nums ${fieldErrors.phone
                                        ? "border-red-400 focus:border-red-500 bg-red-50/30"
                                        : "border-zinc-200/90 focus:border-blue-500"
                                    }`}
                            />
                            {fieldErrors.phone && (
                                <p className="mt-1.5 text-xs font-medium text-red-600">
                                    {fieldErrors.phone}
                                </p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor="agent-role"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Rol en el equipo
                            </label>
                            <select
                                id="agent-role"
                                name="role"
                                value={role}
                                onChange={(e) =>
                                    setRole(e.target.value as "Sales Agent" | "Admin")
                                }
                                disabled={isSubmitting}
                                className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
                            >
                                <option value="Sales Agent">Asesor de ventas</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="agent-status"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Estado inicial
                            </label>
                            <select
                                id="agent-status"
                                name="status"
                                value={status}
                                onChange={(e) =>
                                    setStatus(e.target.value as "Active" | "Inactive")
                                }
                                disabled={isSubmitting}
                                className="w-full px-3.5 py-2.5 text-xs sm:text-[13px] bg-white border border-zinc-200/90 rounded-xl text-zinc-700 hover:bg-zinc-50 focus:outline-none focus:border-blue-500 transition cursor-pointer"
                            >
                                <option value="Active">Activo</option>
                                <option value="Inactive">Inactivo</option>
                            </select>
                        </div>
                    </div>

                    {/* Nota informativa sobre entrega de credenciales */}
                    <div className="bg-blue-50 text-blue-700 border border-blue-100 rounded-xl px-3.5 py-3 flex items-start gap-2.5 text-xs">
                        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                            {statusText ||
                                "Al guardar, se enviará un correo automáticamente al agente con una contraseña temporal para iniciar sesión."}
                        </p>
                    </div>
                </div>

                {/* Pie del formulario con botones de ancho completo en móvil */}
                <div className="px-5 sm:px-6 py-4 bg-zinc-50/70 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                        <Link
                            href="/team"
                            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200/90 rounded-xl hover:bg-zinc-50 transition"
                        >
                            Cancelar
                        </Link>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-2xs disabled:opacity-50 transition cursor-pointer"
                        >
                            {isSubmitting ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                                <UserPlus className="w-3.5 h-3.5" />
                            )}
                            <span>{isSubmitting ? "Guardando..." : "Crear agente"}</span>
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}