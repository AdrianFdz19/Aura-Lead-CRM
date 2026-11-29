"use client";

import { useState, useEffect, useRef } from "react";
import { Bot, ChevronLeft, Sparkles, Check, CheckCheck, Play, X, Film } from "lucide-react";
import { useStore } from "@/store/useStore";
import { MessageSkeleton } from "./MessageSkeleton";

interface ChatWindow {
    selectedChat: any;
    setSelectedChat: (e: any) => void;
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
        return `https://www.youtube.com/embed/${videoId}?start=${Math.max(0, Math.floor(startSeconds))}&rel=0`;
    } catch {
        return null;
    }
}

// The part of the video where the chat ai assistant is explained, is on minute 1 with 8 seconds.

export default function ChatWindow({
    selectedChat,
    setSelectedChat,
}: ChatWindow) {
    const [isLoadingChat, setIsLoadingChat] = useState(false);
    const { messages: allMessages, sendMessage } = useStore();
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiResponse, setAiResponse] = useState<string | null>(null);
    const [inputText, setInputText] = useState("");
    const [showDemoVideoModal, setShowDemoVideoModal] = useState(false);
    const [demoNotice, setDemoNotice] = useState<string | null>(null);

    const messages = selectedChat ? allMessages[selectedChat.id] || [] : [];
    const messagesContainerRef = useRef<HTMLDivElement>(null);

    const embedUrl = getYouTubeEmbedUrl(DEMO_VIDEO_CONFIG.watchUrl, DEMO_VIDEO_CONFIG.startAtSeconds);

    useEffect(() => {
        if (selectedChat) {
            setIsLoadingChat(true);
            const timer = setTimeout(() => setIsLoadingChat(false), 500);
            return () => clearTimeout(timer);
        }
    }, [selectedChat]);

    useEffect(() => {
        if (messagesContainerRef.current) {
            const { scrollHeight, clientHeight } = messagesContainerRef.current;
            messagesContainerRef.current.scrollTo({
                top: scrollHeight - clientHeight,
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

        const lastMsgIndex: number = messages.length - 1;
        const { conversationId, senderType, messageText } = messages[lastMsgIndex];

        setIsGenerating(true);
        setDemoNotice(null);

        try {
            const body = {
                conversationId,
                senderType,
                messageText,
            };

            const res = await fetch(`/api/chat/suggest-response`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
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

            if (res.ok) {
                setAiResponse(data.reply);
                console.log("Recibido con exito.", data);
            } else {
                console.log("Fallo del cliente.");
            }
        } catch (err) {
            console.error("Fallo del servidor:", err);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSendMessage = async (text: string) => {
        if (!selectedChat || !text.trim()) return;

        const messageToSend = text;
        setInputText("");
        await sendMessage(selectedChat.id, messageToSend);
    };

    return (
        <div
            className={`flex flex-col bg-slate-100/70 overflow-hidden
                w-full
                md:w-2/3
                ${selectedChat ? "flex" : "hidden md:flex"}
            `}
        >
            {selectedChat ? (
                <>
                    {/* Header del Chat */}
                    <div className="px-6 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setSelectedChat(null)}
                                className="md:hidden p-1 -ml-2 text-slate-600"
                            >
                                <ChevronLeft size={24} />
                            </button>

                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-indigo-600 text-xs">
                                {selectedChat.lead.name.charAt(0)}
                            </div>
                            <span className="font-semibold text-slate-900">
                                {selectedChat.lead.name}
                            </span>
                        </div>
                    </div>

                    {/* Area de Mensajes */}
                    <div
                        ref={messagesContainerRef}
                        className="flex-1 overflow-y-auto p-8 space-y-4"
                    >
                        {isLoadingChat ? (
                            <MessageSkeleton />
                        ) : (
                            messages.map((msg) => (
                                <div
                                    key={msg.id}
                                    className={`flex ${msg.senderType === "AGENT" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    <div
                                        className={`relative max-w-[70%] px-4 py-3 rounded-2xl text-sm shadow-md ${msg.senderType === "AGENT"
                                            ? "bg-gradient-to-br from-indigo-500 to-violet-600 text-white rounded-br-none"
                                            : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-none"
                                            }`}
                                    >
                                        <div className="pr-8">{msg.messageText}</div>
                                        {msg.senderType === "AGENT" && (
                                            <div className="absolute bottom-1.5 right-2.5 flex items-center gap-1">
                                                {(() => {
                                                    switch (msg.status) {
                                                        case "read":
                                                            return (
                                                                <CheckCheck
                                                                    size={16}
                                                                    className="text-sky-300"
                                                                />
                                                            );
                                                        case "delivered":
                                                            return (
                                                                <CheckCheck
                                                                    size={16}
                                                                    className="text-white/70"
                                                                />
                                                            );
                                                        case "sent":
                                                            return (
                                                                <Check
                                                                    size={16}
                                                                    className="text-white/70"
                                                                />
                                                            );
                                                        default:
                                                            return (
                                                                <Check
                                                                    size={16}
                                                                    className="text-white/40"
                                                                />
                                                            );
                                                    }
                                                })()}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Input */}
                    <div className="flex-none p-4 bg-white/80 backdrop-blur-sm border-t border-slate-200/80">
                        {aiResponse && (
                            <div className="mb-3 p-3 bg-indigo-50 border border-indigo-200/50 rounded-xl flex items-start justify-between animate-in fade-in slide-in-from-bottom-2">
                                <div className="text-xs text-indigo-900 font-medium">
                                    <span className="block font-bold mb-1">Sugerencia IA:</span>
                                    {aiResponse}
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => {
                                            setInputText(aiResponse);
                                            setAiResponse(null);
                                        }}
                                        className="text-indigo-600 hover:text-indigo-800 p-1 font-bold"
                                    >
                                        ✓
                                    </button>
                                    <button
                                        onClick={() => setAiResponse(null)}
                                        className="text-slate-400 hover:text-red-500 p-1 font-bold"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        )}

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleSendMessage(inputText);
                            }}
                            className="flex gap-2"
                        >
                            <button
                                type="button"
                                disabled={isGenerating}
                                onClick={suggestResponse}
                                title="Sugerir respuesta con IA"
                                className="p-2.5 bg-indigo-50 text-indigo-400 hover:bg-indigo-100 hover:text-indigo-600 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isGenerating ? (
                                    <div className="animate-spin h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full" />
                                ) : (
                                    <Sparkles size={20} />
                                )}
                            </button>

                            <input
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                placeholder="Escribe un mensaje..."
                                className="flex-1 bg-slate-100 border border-slate-200/80 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 placeholder:text-slate-400"
                            />

                            <button
                                type="submit"
                                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
                            >
                                Enviar
                            </button>
                        </form>
                    </div>
                </>
            ) : (
                <div className="hidden md:flex flex-col items-center justify-center h-full text-slate-400 gap-2">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center">
                        <Bot size={24} />
                    </div>
                    <p className="text-sm">Selecciona una conversación</p>
                </div>
            )}

            {/* Mock Modal: AI Suggested Reply Demo Video */}
            {showDemoVideoModal && (
                <div
                    onClick={() => setShowDemoVideoModal(false)}
                    className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900">
                                        {DEMO_VIDEO_CONFIG.title}
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        Public demo mode • Live AI generation paused
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDemoVideoModal(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                                aria-label="Close modal"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="p-6 space-y-4">
                            <p className="text-sm text-slate-700 leading-relaxed">
                                To see the{" "}
                                <span className="font-semibold text-slate-900">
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

                            {/* Video Player / Mockup at the Specific Timestamp */}
                            {embedUrl ? (
                                <div className="space-y-2">
                                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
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
                                            className="text-indigo-600 hover:underline font-medium"
                                        >
                                            Open on YouTube ↗
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <div className="aspect-video w-full rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 flex flex-col justify-between border border-slate-800 relative overflow-hidden">
                                    <div className="flex items-center justify-between text-xs text-indigo-200/90">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 font-medium">
                                            <Film size={13} />
                                            Demo Video Mockup
                                        </span>
                                        <span className="font-mono bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-1 rounded-full">
                                            Scene: {DEMO_VIDEO_CONFIG.timestampLabel} ({DEMO_VIDEO_CONFIG.startAtSeconds}s)
                                        </span>
                                    </div>

                                    <div className="flex flex-col items-center text-center gap-3 my-auto">
                                        <div className="w-14 h-14 rounded-full bg-indigo-500/90 text-white flex items-center justify-center shadow-lg shadow-indigo-950/60">
                                            <Play size={24} className="ml-0.5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-white">
                                                Video playback starts at {DEMO_VIDEO_CONFIG.timestampLabel}
                                            </p>
                                            <p className="text-xs text-slate-300 max-w-md mt-1">
                                                Shows how an agent requests AI reply suggestions, searches
                                                matching properties, and updates the lead pipeline.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Simulated Timeline with Chapter Marker */}
                                    <div className="space-y-1.5">
                                        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                                            <div className="h-full w-2/5 bg-indigo-400 rounded-full" />
                                        </div>
                                        <div className="flex justify-between text-[11px] font-mono text-slate-400">
                                            <span>00:00 Intro</span>
                                            <span className="text-indigo-300 font-semibold">
                                                ▲ {DEMO_VIDEO_CONFIG.timestampLabel} AI Suggested Reply
                                            </span>
                                            <span>03:30 Outro</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                                Tip: Feel free to continue exploring chats and properties.
                            </span>
                            <button
                                onClick={() => setShowDemoVideoModal(false)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}