// components/ChatModal.tsx
"use client";

import { useState, useEffect } from "react";
import { Sparkles, Play, X, Film } from "lucide-react";

interface ChatModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: Date;
};

// Configure your demo video and exact timestamp for the AI Assistant feature
const DEMO_VIDEO_CONFIG = {
    title: "AuraLead CRM — Demo: AI Property Assistant",
    timestampLabel: "01:46",
    startAtSeconds: 106,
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

const initialMessages: Message[] = [
    {
        id: "1",
        role: "assistant",
        content: "Hola, soy tu asistente inmobiliario. ¿En qué puedo ayudarte hoy?",
        createdAt: new Date(),
    },
];

export default function ChatModal({ isOpen, onClose }: ChatModalProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [showDemoVideoModal, setShowDemoVideoModal] = useState(false);
    const [demoNotice, setDemoNotice] = useState<string | null>(null);

    const embedUrl = getYouTubeEmbedUrl(
        DEMO_VIDEO_CONFIG.watchUrl,
        DEMO_VIDEO_CONFIG.startAtSeconds
    );

    useEffect(() => {
        if (!showDemoVideoModal) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setShowDemoVideoModal(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [showDemoVideoModal]);

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const messageText = input;
        const userMessage: Message = {
            id: Date.now().toString(),
            role: "user",
            content: messageText,
            createdAt: new Date(),
        };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInput("");
        setIsLoading(true);
        setDemoNotice(null);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    message: messageText,
                    history: updatedMessages,
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (response.status === 403 || data?.code === "LIVE_AI_DISABLED_DEMO") {
                setDemoNotice(
                    data?.error ||
                    "Live AI generation is disabled in this public demo environment."
                );
                setShowDemoVideoModal(true);
                return;
            }

            if (response.ok && data.reply) {
                const aiMessage: Message = {
                    id: (Date.now() + 1).toString(),
                    role: "assistant",
                    content: data.reply,
                    createdAt: new Date(),
                };
                setMessages((prev) => [...prev, aiMessage]);
            }
        } catch (error) {
            console.error("Error sending chat message:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg h-[600px] flex flex-col overflow-hidden">
                    <div className="p-4 border-b flex justify-between items-center bg-gray-50">
                        <h2 className="font-semibold text-gray-700">Asistente IA</h2>
                        <button
                            onClick={onClose}
                            className="text-gray-500 hover:text-black font-bold text-xl"
                        >
                            ×
                        </button>
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto space-y-4">
                        {messages.map((m) => (
                            <div
                                key={m.id}
                                className={`p-3 rounded-lg max-w-[80%] ${m.role === "user"
                                    ? "bg-blue-600 text-white ml-auto"
                                    : "bg-gray-100 text-gray-800"
                                    }`}
                            >
                                {m.content}
                            </div>
                        ))}
                        {isLoading && <p className="text-xs text-gray-400">Pensando...</p>}
                    </div>

                    <form onSubmit={sendMessage} className="p-4 border-t bg-gray-50 flex gap-2">
                        <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 border rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="Pregunta sobre propiedades..."
                        />
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                        >
                            Enviar
                        </button>
                    </form>
                </div>
            </div>

            {/* Modal: AI Assistant Demo Video */}
            {showDemoVideoModal && (
                <div
                    onClick={() => setShowDemoVideoModal(false)}
                    className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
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
                                    AI Assistant
                                </span>{" "}
                                feature in action (searching property inventory and answering
                                real-estate inquiries grounded in catalog data), here is the demo
                                video jumping right to that section:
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
                                            className="text-blue-600 hover:underline font-medium"
                                        >
                                            Open on YouTube ↗
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <div className="aspect-video w-full rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 flex flex-col justify-between border border-slate-800 relative overflow-hidden">
                                    <div className="flex items-center justify-between text-xs text-blue-200/90">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 font-medium">
                                            <Film size={13} />
                                            Demo Video Mockup
                                        </span>
                                        <span className="font-mono bg-blue-500/30 border border-blue-400/30 px-2.5 py-1 rounded-full">
                                            Scene: {DEMO_VIDEO_CONFIG.timestampLabel} ({DEMO_VIDEO_CONFIG.startAtSeconds}s)
                                        </span>
                                    </div>

                                    <div className="flex flex-col items-center text-center gap-3 my-auto">
                                        <div className="w-14 h-14 rounded-full bg-blue-500/90 text-white flex items-center justify-center shadow-lg shadow-blue-950/60">
                                            <Play size={24} className="ml-0.5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-white">
                                                Video playback starts at {DEMO_VIDEO_CONFIG.timestampLabel}
                                            </p>
                                            <p className="text-xs text-slate-300 max-w-md mt-1">
                                                Shows how agents query property context and receive
                                                grounded responses from the real-estate AI assistant.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Simulated Timeline with Chapter Marker */}
                                    <div className="space-y-1.5">
                                        <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                                            <div className="h-full w-3/5 bg-blue-400 rounded-full" />
                                        </div>
                                        <div className="flex justify-between text-[11px] font-mono text-slate-400">
                                            <span>00:00 Intro</span>
                                            <span className="text-blue-300 font-semibold">
                                                ▲ {DEMO_VIDEO_CONFIG.timestampLabel} AI Assistant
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
                                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                            >
                                Got it
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}