"use client";

import { MessageSquare, Search } from "lucide-react";
import { formatDate } from "../../utils/formatDate";
import { SidebarSkeleton } from "./SidebarSkeleton";

interface ChatSidebarProps {
    selectedChat: any;
    handleSelectChat: (conv: any) => void;
    searchTerm: string;
    setSearchTerm: (value: string) => void;
    setActiveFilter: (filter: "All" | "Unread") => void;
    activeFilter: "All" | "Unread";
    filteredConversations: any[];
    isLoading: boolean;
}

const AVATAR_STYLES = [
    "bg-blue-50 text-blue-700 border-blue-200/80",
    "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    "bg-amber-50 text-amber-800 border-amber-200/80",
    "bg-cyan-50 text-cyan-700 border-cyan-200/80",
    "bg-zinc-100 text-zinc-700 border-zinc-200/80",
];

export default function ChatSidebar({
    selectedChat,
    handleSelectChat,
    searchTerm,
    setSearchTerm,
    setActiveFilter,
    activeFilter,
    filteredConversations,
    isLoading,
}: ChatSidebarProps) {
    const getAvatarColor = (name: string) => {
        const firstLetter = name.trim()[0]?.toUpperCase() || "A";
        const charCode = firstLetter.charCodeAt(0);
        return AVATAR_STYLES[charCode % AVATAR_STYLES.length];
    };

    return (
        <aside
            className={`w-full md:w-80 lg:w-96 bg-white border-r border-zinc-200/80 flex flex-col shrink-0 ${selectedChat ? "hidden md:flex" : "flex"
                }`}
        >
            {/* Cabecera */}
            <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <h2 className="font-bold text-zinc-900 text-base tracking-tight">
                        Mensajes
                    </h2>
                    <span className="px-2 py-0.5 text-[11px] font-semibold tabular-nums bg-slate-50 text-zinc-700 border border-zinc-200/80 rounded-full">
                        {filteredConversations.length}
                    </span>
                </div>
            </div>

            {/* Búsqueda y chips de filtro */}
            <div className="p-4 space-y-3 border-b border-zinc-100 bg-zinc-50/40">
                <div className="relative w-full">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        placeholder="Buscar por nombre..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-[13px] bg-white border border-zinc-200/90 rounded-xl text-zinc-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition"
                    />
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveFilter("All")}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${activeFilter === "All"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "bg-white text-slate-600 border border-zinc-200/90 hover:bg-zinc-50 hover:text-zinc-900"
                            }`}
                    >
                        Todos
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveFilter("Unread")}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${activeFilter === "Unread"
                            ? "bg-blue-600 text-white shadow-2xs"
                            : "bg-white text-slate-600 border border-zinc-200/90 hover:bg-zinc-50 hover:text-zinc-900"
                            }`}
                    >
                        No leídos
                    </button>
                </div>
            </div>

            {/* Lista de conversaciones */}
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
                {isLoading ? (
                    <SidebarSkeleton />
                ) : filteredConversations.length > 0 ? (
                    filteredConversations.map((conv) => {
                        const leadName = conv.lead?.name?.trim() || "Sin nombre";
                        const lastMsg = conv.messages?.[0];
                        const isSelected = selectedChat?.id === conv.id;
                        const isUnread =
                            lastMsg?.senderType === "LEAD" &&
                            !isSelected &&
                            lastMsg?.isReadByAgent !== true;

                        return (
                            <div
                                key={conv.id}
                                role="button"
                                tabIndex={0}
                                onClick={() => handleSelectChat(conv)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        handleSelectChat(conv);
                                    }
                                }}
                                className={`px-4 py-3.5 cursor-pointer transition-all duration-150 ease-out active:bg-zinc-100/80 flex items-center gap-3 focus:outline-none ${isSelected
                                    ? "bg-blue-50/50 border-l-4 border-l-blue-600 pl-3.5"
                                    : "hover:bg-zinc-50/90"
                                    }`}
                            >
                                <div
                                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs uppercase shrink-0 border ${getAvatarColor(
                                        leadName
                                    )}`}
                                >
                                    {leadName.charAt(0).toUpperCase()}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2 mb-0.5">
                                        <span
                                            className={`text-xs sm:text-[13px] truncate capitalize ${isUnread
                                                ? "font-bold text-zinc-900"
                                                : "font-semibold text-zinc-800"
                                                }`}
                                        >
                                            {leadName}
                                        </span>
                                        <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                                            {conv.lastMessageAt ? formatDate(conv.lastMessageAt) : ""}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <p
                                            className={`text-xs truncate ${isUnread
                                                ? "font-semibold text-zinc-700"
                                                : "text-slate-500"
                                                }`}
                                        >
                                            {lastMsg?.messageText || "Sin mensajes"}
                                        </p>
                                        {isUnread && (
                                            <span
                                                aria-label="Mensaje no leído"
                                                className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="p-8 text-center space-y-1.5">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 mx-auto mb-2 flex items-center justify-center">
                            <MessageSquare className="w-4 h-4" />
                        </div>
                        <p className="text-xs font-semibold text-zinc-800">
                            No se encontraron conversaciones
                        </p>
                        <p className="text-xs text-slate-500">
                            Prueba ajustando la búsqueda o el filtro activo.
                        </p>
                    </div>
                )}
            </div>
        </aside>
    );
}