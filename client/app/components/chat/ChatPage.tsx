"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Pusher from "pusher-js";
import { useStore } from "@/store/useStore";
import ChatSidebar from "./ChatSidebar";
import ChatWindow from "./ChatWindow";

export default function ChatPage({ tenantId }: { tenantId: string }) {
  const {
    messages: allMessages,
    conversations,
    setConversations,
    handleIncomingMessage,
    updateMessageStatus,
    setActiveConversationId,
    markConversationAsRead
  } = useStore();

  const [selectedChat, setSelectedChat] = useState<any | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<"All" | "Unread">("All");
  const [isLoadingConversations, setIsLoadingConversations] = useState(
    conversations.length === 0
  );

  useEffect(() => {
    let active = true;

    if (conversations.length === 0) {
      setIsLoadingConversations(true);
    }

    fetch("/api/conversations", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!active || !data) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.items)
            ? data.items
            : [];
        setConversations(list);
      })
      .catch((err) => {
        console.error("Error al cargar conversaciones:", err);
      })
      .finally(() => {
        if (active) setIsLoadingConversations(false);
      });

    return () => {
      active = false;
    };
  }, [conversations.length, setConversations]);

  const filteredConversations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return conversations.filter((conv: any) => {
      const leadName = (conv.lead?.name || "").toLowerCase();
      const searchMatch =
        normalizedSearch === "" || leadName.includes(normalizedSearch);

      const lastMessage = conv.messages?.[0];
      const isUnread = lastMessage?.senderType === "LEAD";
      const filterMatch =
        activeFilter === "All" || (activeFilter === "Unread" && isUnread);

      return searchMatch && filterMatch;
    });
  }, [conversations, searchTerm, activeFilter]);

  useEffect(() => {
    if (!tenantId) return;

    const pusherClient = new Pusher(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    });

    const channel = pusherClient.subscribe(`tenant-${tenantId}`);

    channel.bind("new-message", (data: any) => {
      handleIncomingMessage(data);
    });

    channel.bind(
      "message-status-update",
      (data: {
        messageId: string;
        conversationId: string;
        status: "sent" | "delivered" | "read";
      }) => {
        updateMessageStatus(data.conversationId, data.messageId, data.status);
      }
    );

    return () => {
      channel.unbind_all();
      pusherClient.unsubscribe(`tenant-${tenantId}`);
      pusherClient.disconnect();
    };
  }, [tenantId, handleIncomingMessage, updateMessageStatus]);

  const handleSelectChat = useCallback(
    async (conv: any) => {
      setSelectedChat(conv);
      markConversationAsRead(conv.id);
      setActiveConversationId(conv.id);

      if (!allMessages[conv.id]) {
        try {
          const res = await fetch(`/api/conversations/${conv.id}/messages`, {
            cache: "no-store",
          });
          if (!res.ok) return;
          const data = await res.json();
          const msgs = Array.isArray(data)
            ? data
            : Array.isArray(data.items)
              ? data.items
              : [];
          useStore.getState().setMessages(conv.id, msgs);
        } catch (err) {
          console.error("Error al cargar mensajes de la conversación:", err);
        }
      }
    },
    [allMessages]
  );

  return (
    <div className="h-[calc(100vh-128px)] md:h-[calc(100vh-112px)] bg-white rounded-2xl border border-zinc-200/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] flex overflow-hidden">
      <ChatSidebar
        selectedChat={selectedChat}
        handleSelectChat={handleSelectChat}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        setActiveFilter={setActiveFilter}
        activeFilter={activeFilter}
        filteredConversations={filteredConversations}
        isLoading={isLoadingConversations}
      />

      <ChatWindow
        selectedChat={selectedChat}
        setSelectedChat={setSelectedChat}
      />
    </div>
  );
}