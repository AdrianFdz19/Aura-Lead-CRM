"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";
import Link from "next/link";
import {
    ArrowLeft,
    Image as ImageIcon,
    Info,
    Loader2,
    Save,
    X,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { TeamUser } from "@/app/types/user";

type FieldErrorKey = "name" | "email" | "phone";

export default function EditAgentPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const agentId = params?.id ?? "";

    const { showToast } = useToast();

    const currentUser = useStore((state) => state.currentUser);
    const team = useStore((state) => state.team);
    const updateAgent = useStore((state) => state.updateAgent);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [role, setRole] = useState<"Sales Agent" | "Admin">("Sales Agent");
    const [status, setStatus] = useState<"Active" | "Inactive">("Active");

    const [existingAvatar, setExistingAvatar] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const [isLoadingAgent, setIsLoadingAgent] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<
        Partial<Record<FieldErrorKey, string>>
    >({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusText, setStatusText] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const populateFromAgent = (member: TeamUser) => {
        setName(member.name ?? "");
        setEmail(member.email ?? "");
        setPhone(member.phone ?? "");
        setRole(member.role === "ADMIN" ? "Admin" : "Sales Agent");
        setStatus(member.isActive ? "Active" : "Inactive");
        setExistingAvatar(member.avatar ?? null);
    };

    useEffect(() => {
        if (!agentId) return;

        const fromStore = team.find((m) => m.id === agentId);
        if (fromStore) {
            populateFromAgent(fromStore);
            setIsLoadingAgent(false);
            return;
        }

        let active = true;
        (async () => {
            try {
                const res = await fetch("/api/users", { cache: "no-store" });
                if (!res.ok) {
                    if (active) setNotFound(true);
                    return;
                }
                const data = await res.json();
                const list: TeamUser[] = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.users)
                        ? data.users
                        : [];
                const found = list.find((m) => m.id === agentId);
                if (active) {
                    if (found) {
                        populateFromAgent(found);
                    } else {
                        setNotFound(true);
                    }
                }
            } catch {
                if (active) setNotFound(true);
            } finally {
                if (active) setIsLoadingAgent(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [agentId, team]);

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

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

    const handleClearSelectedFile = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl(null);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!agentId) return;

        setErrorMsg(null);
        setFieldErrors({});
        setStatusText("Guardando cambios del agente...");
        setIsSubmitting(true);

        try {
            let avatarKeyToSave: string | undefined = undefined;

            // 1. Si se seleccionó una foto nueva, subir a S3 vía /api/upload-url primero
            if (selectedFile) {
                setStatusText("Subiendo nueva foto de perfil...");

                const uploadRes = await fetch("/api/upload-url", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fileType: selectedFile.type,
                        folder: `users/avatars/${agentId}`,
                    }),
                });

                if (!uploadRes.ok) {
                    throw new Error("No se pudo preparar la subida de la imagen.");
                }

                const { uploadUrl, fileKey } = await uploadRes.json();

                const putRes = await fetch(uploadUrl, {
                    method: "PUT",
                    headers: {
                        "Content-Type": selectedFile.type,
                    },
                    body: selectedFile,
                });

                if (!putRes.ok) {
                    throw new Error("No se pudo subir la imagen de perfil.");
                }

                avatarKeyToSave = fileKey;
            }

            // 2. Actualizar datos del agente en PATCH /api/users/[id]
            setStatusText("Actualizando información en el CRM...");

            const payload: Record<string, unknown> = {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                phone: phone.trim() || null,
                role: role === "Admin" ? "ADMIN" : "AGENT",
                isActive: status === "Active",
            };

            if (avatarKeyToSave) {
                payload.avatar = avatarKeyToSave;
            }

            const patchRes = await fetch(`/api/users/${agentId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await patchRes.json().catch(() => ({}));

            if (!patchRes.ok) {
                if (data?.field && ["name", "email", "phone"].includes(data.field)) {
                    const key = data.field as FieldErrorKey;
                    setFieldErrors({ [key]: data.error });
                    setErrorMsg(data.error);
                } else {
                    setErrorMsg(data.error || "No se pudieron guardar los cambios.");
                }
                setStatusText(null);
                setIsSubmitting(false);
                return;
            }

            const updatedUser: TeamUser | undefined = data?.user;
            if (updatedUser) {
                updateAgent(updatedUser);
            }

            showToast({
                variant: "success",
                message: "Cambios del agente guardados.",
            });
            router.push("/team");
            router.refresh();
        } catch (error) {
            console.error("Error al editar agente:", error);
            setErrorMsg(
                error instanceof Error
                    ? error.message
                    : "Ocurrió un error inesperado al actualizar el agente."
            );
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
                        Solo los administradores pueden editar la información de los miembros del equipo.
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

    if (isLoadingAgent) {
        return (
            <div className="w-full max-w-3xl mx-auto space-y-6 pb-8">
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-6 space-y-4 animate-pulse">
                    <div className="h-6 w-44 rounded-lg bg-zinc-100" />
                    <div className="h-24 rounded-2xl bg-zinc-100/80" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="h-10 rounded-xl bg-zinc-100" />
                        <div className="h-10 rounded-xl bg-zinc-100" />
                    </div>
                </div>
            </div>
        );
    }

    if (notFound) {
        return (
            <div className="w-full max-w-2xl mx-auto space-y-6 pb-8">
                <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-6 space-y-3">
                    <h1 className="text-lg font-bold text-zinc-900">Agente no encontrado</h1>
                    <p className="text-xs sm:text-[13px] text-slate-500">
                        No encontramos el integrante solicitado o ya no forma parte del equipo.
                    </p>
                    <div className="pt-2">
                        <Link
                            href="/team"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-700 bg-white border border-zinc-200/90 rounded-xl hover:bg-zinc-50 transition"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Volver a Gestión de Equipo</span>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const activeAvatarSrc = previewUrl || existingAvatar;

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
                        Editar agente
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-500 mt-0.5">
                        Actualiza los datos de contacto, rol o estado del integrante.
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

            {/* Formulario de edición */}
            <form
                onSubmit={handleSubmit}
                className="bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] overflow-hidden"
            >
                <div className="p-5 sm:p-6 space-y-6">
                    {/* Foto de perfil */}
                    <div className="bg-slate-50/90 border border-slate-100 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative w-20 h-20 rounded-full bg-white border-2 border-dashed border-zinc-200 flex items-center justify-center overflow-hidden shrink-0">
                            {activeAvatarSrc ? (
                                <img
                                    src={activeAvatarSrc}
                                    alt={name || "Foto de perfil del agente"}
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
                                    <span>
                                        {selectedFile || activeAvatarSrc
                                            ? "Cambiar foto"
                                            : "Subir foto"}
                                    </span>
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
                                        onClick={handleClearSelectedFile}
                                        disabled={isSubmitting}
                                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Descartar nueva foto</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Datos personales */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label
                                htmlFor="edit-agent-name"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Nombre completo <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="edit-agent-name"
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
                                htmlFor="edit-agent-email"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Correo electrónico <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="edit-agent-email"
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
                                htmlFor="edit-agent-phone"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Teléfono
                            </label>
                            <input
                                id="edit-agent-phone"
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
                                htmlFor="edit-agent-role"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Rol en el equipo
                            </label>
                            <select
                                id="edit-agent-role"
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
                                htmlFor="edit-agent-status"
                                className="block text-xs font-semibold text-zinc-700 mb-1.5"
                            >
                                Estado de la cuenta
                            </label>
                            <select
                                id="edit-agent-status"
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

                    {/* Nota informativa de edición */}
                    <div className="bg-blue-50 text-blue-700 border border-blue-100 rounded-xl px-3.5 py-3 flex items-start gap-2.5 text-xs">
                        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">
                            {statusText ||
                                "Los cambios de rol, estado o foto de perfil se aplican de inmediato al guardar."}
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
                                <Save className="w-3.5 h-3.5" />
                            )}
                            <span>{isSubmitting ? "Guardando..." : "Guardar cambios"}</span>
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}