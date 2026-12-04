"use client";

import { useState, useEffect, useRef } from "react";
import {
    Bot,
    ChevronLeft,
    Sparkles,
    Check,
    CheckCheck,
    Play,
    X,
    Film,
    Send,
} from "lucide-react";
import { useStore } from "@/store/useStore";
import { MessageSkeleton } from "./MessageSkeleton";

export interface ConversationItem {
    id: string;
    leadId?: string;
    lastMessageAt?: string | Date | null;
    lead: {
        name?: string | null;
        phone?: string | null;
        email?: string | null;
    };
    messages?: {
        messageText?: string | null;
        senderType?: "LEAD" | "AGENT" | "SYSTEM" | string;
    }[];
}

interface ChatWindowProps {
    selectedChat: ConversationItem | null;
    setSelectedChat: (conv: ConversationItem | null) => void;
}

interface ChatMessageItem {
    id: string;
    conversationId?: string;
    senderType?: "LEAD" | "AGENT" | "SYSTEM" | string;
    messageText: string;
    status?: "sent" | "delivered" | "read" | string;
    createdAt?: string | Date | null;
}

// Configura aquí tu video demo y el segundo exacto donde se muestra "Sugerir respuesta con IA"
const DEMO_VIDEO_CONFIG = {
    title: "AuraLead CRM — Demo: AI Suggested Reply",
    timestampLabel: "01:08",
    startAtSeconds: 68,
    watchUrl: "https://www.youtube.com/watch?v=HL-TYyui-uQ",
};

function getYouTubeEmbedUrl(url: string, startSeconds: number): string | null {
    if (!url) return null;
    try {
        const parsed = new URL(url);
        let videoId = "";

        if (parsed.hostname.includes("youtu.be")) {
            videoId = parsed.pathname.replace("/", "");
        } else if (parsed.pathname.startsWith("/embed/")) {
            videoId = parsed.pathname.split("/embed/")[1]?.split("/")[0] || "";
        } else {
            videoId = parsed.searchParams.get("v") || "";
        }

        if (!videoId) return null;
        return `https://www.youtube.com/embed/${videoId}?start=${Math.max(
            0,
            Math.floor(startSeconds)
        )}&rel=0`;
    } catch {
        return null;
    }
}

type DeliveryStatus = "sent" | "delivered" | "read" | string | undefined;

function MessageStatusTicks({ status }: { status: DeliveryStatus }) {
    if (status === "read") {
        return (
            <CheckCheck
                className="w-3.5 h-3.5 text-sky-200 shrink-0"
                aria-label="Leído"
            />
        );
    }

    if (status === "delivered") {
        return (
            <CheckCheck
                className="w-3.5 h-3.5 text-white/75 shrink-0"
                aria-label="Entregado"
            />
        );
    }

    return (
        <Check
            className="w-3.5 h-3.5 text-white/70 shrink-0"
            aria-label="Enviado"
        />
    );
}

function formatMessageTime(dateInput?: string | Date | null): string {
    if (!dateInput) return "";
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("es-MX", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    }).format(date);
}

export default function ChatWindow({
    selectedChat,
    setSelectedChat,
}: ChatWindowProps) {
    const allMessages = useStore((state) => state.messages) as Record<
        string,
        ChatMessageItem[]
    >;
    const sendMessage = useStore((state) => state.sendMessage);

    const [isLoadingChat, setIsLoadingChat] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiResponse, setAiResponse] = useState<string | null>(null);
    const [inputText, setInputText] = useState("");
    const [showDemoVideoModal, setShowDemoVideoModal] = useState(false);
    const [demoNotice, setDemoNotice] = useState<string | null>(null);

    const messages = selectedChat ? allMessages[selectedChat.id] || [] : [];
    const messagesContainerRef = useRef<HTMLDivElement>(null);

    const embedUrl = getYouTubeEmbedUrl(
        DEMO_VIDEO_CONFIG.watchUrl,
        DEMO_VIDEO_CONFIG.startAtSeconds
    );

    useEffect(() => {
        if (!selectedChat) {
            setIsLoadingChat(false);
            return;
        }

        setAiResponse(null);
        setDemoNotice(null);

        if (!allMessages[selectedChat.id]) {
            setIsLoadingChat(true);
        } else {
            setIsLoadingChat(false);
        }
    }, [selectedChat, allMessages]);

    useEffect(() => {
        if (isLoadingChat && messages.length > 0) {
            setIsLoadingChat(false);
        }
    }, [isLoadingChat, messages.length]);

    useEffect(() => {
        if (messagesContainerRef.current) {
            const { scrollHeight, clientHeight } = messagesContainerRef.current;
            messagesContainerRef.current.scrollTo({
                top: Math.max(0, scrollHeight - clientHeight),
                behavior: "smooth",
            });
        }
    }, [messages, selectedChat]);

    useEffect(() => {
        if (!showDemoVideoModal) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setShowDemoVideoModal(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showDemoVideoModal]);

    const suggestResponse = async () => {
        if (!selectedChat || messages.length === 0) return;

        const lastMsg = messages[messages.length - 1];
        const { senderType, messageText } = lastMsg;

        setIsGenerating(true);
        setDemoNotice(null);

        try {
            const res = await fetch(`/api/chat/suggest-response`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    conversationId: selectedChat.id,
                    senderType,
                    messageText,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (data?.code === "LIVE_AI_DISABLED_DEMO") {
                setDemoNotice(
                    data?.error ||
                    "La generación en vivo con IA está desactivada en este entorno de demostración."
                );
                setShowDemoVideoModal(true);
                return;
            }

            if (res.ok && typeof data?.reply === "string") {
                setAiResponse(data.reply);
            }
        } catch (err) {
            console.error("Error al solicitar sugerencia de IA:", err);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSendMessage = async (text: string) => {
        const trimmed = text.trim();
        if (!selectedChat || !trimmed) return;

        setInputText("");
        await sendMessage(selectedChat.id, trimmed);
    };

    const leadName = selectedChat?.lead?.name?.trim() || "Sin nombre";

    return (
        <section
            className={`flex flex-col bg-zinc-50/70 overflow-hidden w-full md:flex-1 ${selectedChat ? "flex" : "hidden md:flex"
                }`}
        >
            {selectedChat ? (
                <>
                    {/* Cabecera del chat */}
                    <div className="px-5 py-3.5 bg-white border-b border-zinc-200/80 flex items-center justify-between gap-3 shrink-0">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                type="button"
                                onClick={() => setSelectedChat(null)}
                                aria-label="Volver a conversaciones"
                                className="md:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>

                            <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-blue-600 text-xs uppercase shrink-0">
                                {leadName.charAt(0)}
                            </div>

                            <div className="min-w-0">
                                <h3 className="font-bold text-zinc-900 text-sm capitalize truncate">
                                    {leadName}
                                </h3>
                                <p className="text-[11px] text-slate-500 truncate">
                                    {selectedChat.lead?.phone ||
                                        selectedChat.lead?.email ||
                                        "Conversación de WhatsApp"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Área de mensajes */}
                    <div
                        ref={messagesContainerRef}
                        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5"
                    >
                        {isLoadingChat && messages.length === 0 ? (
                            <MessageSkeleton />
                        ) : messages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 gap-1.5">
                                <p className="text-xs font-semibold text-zinc-700">
                                    Aún no hay mensajes en este chat
                                </p>
                                <p className="text-xs text-slate-400">
                                    Envía el primer mensaje para iniciar la conversación con{" "}
                                    <span className="capitalize">{leadName}</span>.
                                </p>
                            </div>
                        ) : (
                            messages.map((msg) => {
                                const isAgent = msg.senderType === "AGENT";
                                const formattedTime = formatMessageTime(msg.createdAt);

                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex ${isAgent ? "justify-end" : "justify-start"}`}
                                    >
                                        <div
                                            className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-2xs ${isAgent
                                                    ? "bg-blue-600 text-white rounded-br-sm"
                                                    : "bg-white text-zinc-800 border border-zinc-200/80 rounded-bl-sm"
                                                }`}
                                        >
                                            {/* Texto del mensaje */}
                                            <div className="whitespace-pre-wrap break-words">
                                                {msg.messageText}
                                            </div>

                                            {/* Footer inferior: hora + checks (solo en mensajes de agente) */}
                                            <div className="mt-1 flex items-center justify-end gap-1 select-none">
                                                {formattedTime && (
                                                    <span
                                                        className={`text-[10px] leading-none tabular-nums ${isAgent ? "text-white/75" : "text-slate-400"
                                                            }`}
                                                    >
                                                        {formattedTime}
                                                    </span>
                                                )}

                                                {isAgent && (
                                                    <span className="inline-flex items-center">
                                                        {(() => {
                                                            switch (msg.status) {
                                                                case "read":
                                                                    return (
                                                                        <CheckCheck
                                                                            size={15}
                                                                            className="text-sky-200"
                                                                            aria-label="Leído"
                                                                        />
                                                                    );
                                                                case "delivered":
                                                                    return (
                                                                        <CheckCheck
                                                                            size={15}
                                                                            className="text-white/85"
                                                                            aria-label="Entregado"
                                                                        />
                                                                    );
                                                                case "sent":
                                                                    return (
                                                                        <Check
                                                                            size={15}
                                                                            className="text-white/80"
                                                                            aria-label="Enviado"
                                                                        />
                                                                    );
                                                                default:
                                                                    return (
                                                                        <Check
                                                                            size={15}
                                                                            className="text-white/55"
                                                                            aria-label="Enviado"
                                                                        />
                                                                    );
                                                            }
                                                        })()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Barra inferior: sugerencia IA + input + enviar */}
                    <div className="flex-none p-3.5 sm:p-4 bg-white border-t border-zinc-200/80">
                        {aiResponse && (
                            <div className="mb-3 p-3.5 bg-blue-50/70 border border-blue-200/70 rounded-2xl flex items-start justify-between gap-3">
                                <div className="text-xs text-zinc-800 font-medium space-y-1 min-w-0">
                                    <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Sugerencia IA
                                    </span>
                                    <p className="leading-relaxed break-words">{aiResponse}</p>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setInputText(aiResponse);
                                            setAiResponse(null);
                                        }}
                                        aria-label="Usar sugerencia de IA"
                                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-100/70 rounded-lg transition cursor-pointer"
                                    >
                                        <Check className="w-4 h-4 stroke-[2.5]" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAiResponse(null)}
                                        aria-label="Descartar sugerencia de IA"
                                        className="p-1.5 text-slate-400 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        )}

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSendMessage(inputText);
                            }}
                            className="flex items-center gap-2"
                        >
                            <button
                                type="button"
                                disabled={isGenerating || messages.length === 0}
                                onClick={suggestResponse}
                                title="Sugerir respuesta con IA"
                                className="p-2.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                            >
                                {isGenerating ? (
                                    <div className="animate-spin h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full" />
                                ) : (
                                    <Sparkles className="w-4 h-4" />
                                )}
                            </button>

                            <input
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                placeholder="Escribe un mensaje..."
                                className="flex-1 min-w-0 bg-white border border-zinc-200/90 rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] focus:outline-none focus:border-blue-500 text-zinc-900 placeholder:text-slate-400 transition"
                            />

                            <button
                                type="submit"
                                disabled={!inputText.trim()}
                                className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:pointer-events-none text-white px-4 sm:px-5 py-2.5 rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0"
                            >
                                <Send className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Enviar</span>
                            </button>
                        </form>
                    </div>
                </>
            ) : (
                <div className="hidden md:flex flex-col items-center justify-center h-full text-slate-400 gap-2 p-6 text-center">
                    <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Bot className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-zinc-800">
                        Selecciona una conversación
                    </p>
                    <p className="text-xs text-slate-500 max-w-xs">
                        Elige un lead en la columna izquierda para revisar su historial y responder.
                    </p>
                </div>
            )}

            {/* Modal: AI Suggested Reply Demo Video */}
            {showDemoVideoModal && (
                <div
                    onClick={() => setShowDemoVideoModal(false)}
                    className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-2xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-zinc-200/90 overflow-hidden"
                    >
                        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                    <Sparkles className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-zinc-900 truncate">
                                        {DEMO_VIDEO_CONFIG.title}
                                    </h3>
                                    <p className="text-xs text-slate-500 truncate">
                                        Public demo mode • Live AI generation paused
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowDemoVideoModal(false)}
                                className="p-1.5 rounded-xl text-slate-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
                                aria-label="Close modal"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                To see the{" "}
                                <span className="font-semibold text-zinc-900">
                                    AI suggested reply
                                </span>{" "}
                                feature in action (property search, lead status updates, and
                                assisted drafting), here is the demo video jumping right to that
                                section:
                            </p>

                            {demoNotice && (
                                <div className="text-xs bg-amber-50 text-amber-800 border border-amber-200/80 rounded-xl px-3.5 py-2.5">
                                    {demoNotice}
                                </div>
                            )}

                            {embedUrl ? (
                                <div className="space-y-2">
                                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-200">
                                        <iframe
                                            src={embedUrl}
                                            title={DEMO_VIDEO_CONFIG.title}
                                            className="w-full h-full"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <span>Starts at {DEMO_VIDEO_CONFIG.timestampLabel}</span>
                                        <a
                                            href={`${DEMO_VIDEO_CONFIG.watchUrl}&t=${DEMO_VIDEO_CONFIG.startAtSeconds}s`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:underline font-semibold"
                                        >
                                            Open on YouTube ↗
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <div className="aspect-video w-full rounded-xl bg-zinc-900 text-white p-6 flex flex-col justify-between border border-zinc-800">
                                    <div className="flex items-center justify-between text-xs text-zinc-300">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 font-medium">
                                            <Film className="w-3.5 h-3.5" />
                                            Demo Video Mockup
                                        </span>
                                        <span className="font-mono bg-blue-600/30 border border-blue-400/30 px-2.5 py-1 rounded-full">
                                            Scene: {DEMO_VIDEO_CONFIG.timestampLabel} (
                                            {DEMO_VIDEO_CONFIG.startAtSeconds}s)
                                        </span>
                                    </div>

                                    <div className="flex flex-col items-center text-center gap-3 my-auto">
                                        <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg">
                                            <Play className="w-6 h-6 ml-0.5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-white">
                                                Video playback starts at{" "}
                                                {DEMO_VIDEO_CONFIG.timestampLabel}
                                            </p>
                                            <p className="text-xs text-zinc-300 max-w-md mt-1">
                                                Shows how an agent requests AI reply suggestions, searches
                                                matching properties, and updates the lead pipeline.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                                            <div className="h-full w-2/5 bg-blue-500 rounded-full" />
                                        </div>
                                        <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                                            <span>00:00 Intro</span>
                                            <span className="text-blue-300 font-semibold">
                                                ▲ {DEMO_VIDEO_CONFIG.timestampLabel} AI Suggested Reply
                                            </span>
                                            <span>03:30 Outro</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between gap-3">
                            <span className="text-xs text-slate-500">
                                Tip: Feel free to continue exploring chats and properties.
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowDemoVideoModal(false)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}