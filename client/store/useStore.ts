import { create } from 'zustand';
import { Lead } from '@/app/types/lead';
import { Message } from '@/app/types/chat';
import { User, TeamUser } from '@/app/types/user';

// 1. Definimos el estado inicial para poder reutilizarlo
const initialState = {
  leads: [],
  messages: {},
  conversations: [],
  activeConversationId: null as string | null,
  currentUser: undefined, // Lo inicializamos como undefined, se hidratará al cargar
  team: [], // El equipo también se puede cargar desde la API
};

interface AppStore {
  leads: Lead[];
  messages: Record<string, Message[]>;
  conversations: any[];
  currentUser?: User;
  team: TeamUser[];

  // Acciones
  setLeads: (leads: Lead[]) => void;
  setMessages: (conversationId: string, msgs: Message[]) => void;

  setConversations: (convs: any[]) => void;
  setCurrentUser: (user: User) => void;
  setInitialTeam: (initialTeam: TeamUser[]) => void;
  removeAgent: (agentId: string) => void;
  addAgent: (newAgent: TeamUser) => void;
  updateAgent: (updatedAgent: TeamUser) => void;

  sendMessage: (conversationId: string, text: string) => Promise<void>;
  updateMessageStatus: (conversationId: string, messageId: string, status: 'sent' | 'delivered' | 'read') => void;
  markConversationAsRead: (conversationId: string) => Promise<void>;

  activeConversationId: string | null;
  setActiveConversationId: (conversationId: string | null) => void;

  handleIncomingMessage: (payload: { message: Message, conversation: any, lead: any }) => void;
  replaceTempMessage: (conversationId: string, tempId: string, finalMessage: Message) => void;

  updateLeadStatus: (leadId: string, newStatus: string) => void;
  assignAgentToLead: (leadId: string, agentId: string) => void;
  removeLead: (leadId: string) => void;

  // NUEVA ACCIÓN DE LIMPIEZA
  reset: () => void;
}

export const useStore = create<AppStore>((set) => ({
  ...initialState, // Usamos el estado inicial aquí

  setConversations: (conversations) => set({ conversations }),
  setLeads: (leads) => set({ leads }),
  setMessages: (conversationId, msgs) => set((state) => ({
    messages: { ...state.messages, [conversationId]: msgs }
  })),

  // Nueva acción para hidratar el usuario
  setCurrentUser: (user) => set({ currentUser: user }),

  setInitialTeam: (initialTeam) => set({ team: initialTeam }),

  removeAgent: (agentId) => set((state) => ({
    team: state.team.filter((member) => member.id !== agentId)
  })),

  // Acción para añadir un nuevo agente al principio de la lista
  addAgent: (newAgent) => set((state) => ({
    team: [newAgent, ...state.team]
  })),

  // Acción para actualizar un agente existente en la lista
  updateAgent: (updatedAgent) => set((state) => ({
    team: state.team.map((member) => member.id === updatedAgent.id ? updatedAgent : member)
  })),

  markConversationAsRead: async (conversationId: string) => {
    set((state) => {
      const convMessages = state.messages[conversationId] || [];
      const updatedMessages = convMessages.map((msg) =>
        msg.senderType === "LEAD" ? { ...msg, isReadByAgent: true } : msg
      );

      const updatedConversations = state.conversations.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const updatedPreviewMsgs = (conv.messages || []).map((msg: any) =>
          msg.senderType === "LEAD" ? { ...msg, isReadByAgent: true } : msg
        );
        return {
          ...conv,
          messages: updatedPreviewMsgs,
        };
      });

      return {
        messages: {
          ...state.messages,
          [conversationId]: updatedMessages,
        },
        conversations: updatedConversations,
      };
    });

    try {
      await fetch(`/api/conversations/${conversationId}/read`, {
        method: "PATCH",
      });
    } catch (error) {
      console.error("Error al persistir lectura de conversación:", error);
    }
  },

  setActiveConversationId: (conversationId) => set({ activeConversationId: conversationId }),

  // Acción de reseteo: vuelve todo a los valores definidos en initialState
  reset: () => set(initialState),

  sendMessage: async (conversationId, text) => {
    const tempMessage: Message = {
      id: Date.now().toString(),
      messageText: text,
      senderType: 'AGENT',
      conversationId: conversationId,
    };

    // Actualización optimista
    set(state => ({
      messages: {
        ...state.messages,
        [conversationId]: [...(state.messages[conversationId] || []), tempMessage]
      }
    }));

    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ messageText: text }),
      });

      if (!res.ok) throw new Error('Error al enviar');

      const savedMessage = await res.json();
      useStore.getState().replaceTempMessage(conversationId, tempMessage.id, savedMessage);

      // Actualizar el preview en la lista de conversaciones
      set(state => ({
        conversations: state.conversations.map(c =>
          c.id === conversationId
            ? { ...c, messages: [savedMessage], lastMessageAt: new Date().toISOString() }
            : c
        )
      }));

    } catch (error) {
      console.error('Error enviando mensaje:', error);
      // Revertir si falla
      set(state => ({ messages: { ...state.messages, [conversationId]: (state.messages[conversationId] || []).filter(m => m.id !== tempMessage.id) } }));
    }
  },

  handleIncomingMessage: (payload) => {
    const { message, conversation, lead } = payload;
    const isChatCurrentlyOpen =
      useStore.getState().activeConversationId === conversation.id;

    const normalizedMessage: Message = {
      ...message,
      isReadByAgent: isChatCurrentlyOpen ? true : Boolean(message.isReadByAgent),
    };

    set((state) => {
      const leadExists = state.leads.some((l) => l.id === lead.id);
      const updatedLeads = leadExists
        ? state.leads.map((l) =>
          l.id === lead.id
            ? { ...l, lastMessage: normalizedMessage.messageText }
            : l
        )
        : [
          ...state.leads,
          {
            lastMessage: normalizedMessage.messageText,
            status: lead.status || "NEW",
            ...lead,
          },
        ];

      const existingConv = state.conversations.find((c) => c.id === conversation.id);
      const otherConversations = state.conversations.filter(
        (c) => c.id !== conversation.id
      );

      const updatedConv = existingConv
        ? {
          ...existingConv,
          lastMessageAt: conversation.lastMessageAt,
          messages: [normalizedMessage],
        }
        : {
          id: conversation.id,
          lastMessageAt: conversation.lastMessageAt,
          lead: { name: lead.name, waId: lead.waId },
          messages: [normalizedMessage],
        };

      const currentChatMessages = state.messages[conversation.id] || [];
      const messageAlreadyExists = currentChatMessages.some(
        (msg) => msg.id === normalizedMessage.id
      );

      const updatedMessages = {
        ...state.messages,
        [conversation.id]: messageAlreadyExists
          ? currentChatMessages.map((msg) =>
            msg.id === normalizedMessage.id ? normalizedMessage : msg
          )
          : [...currentChatMessages, normalizedMessage],
      };

      return {
        leads: updatedLeads,
        messages: updatedMessages,
        conversations: [updatedConv, ...otherConversations],
      };
    });

    // Si el usuario ya está viendo esa conversación, persistimos la lectura en BD
    if (isChatCurrentlyOpen) {
      void fetch(`/api/conversations/${conversation.id}/read`, {
        method: "PATCH",
      }).catch((err) =>
        console.error("Error marcando lectura en tiempo real:", err)
      );
    }
  },

  updateMessageStatus: (conversationId: string, messageId: string, status: 'sent' | 'delivered' | 'read') => {
    set((state) => {
      const conversationMessages = state.messages[conversationId] || [];
      const updatedMessages = conversationMessages.map((msg) =>
        msg.id === messageId ? { ...msg, status } : msg
      );
      return {
        messages: {
          ...state.messages,
          [conversationId]: updatedMessages
        }
      };
    });
  },

  // Update Lead Status
  updateLeadStatus: (leadId: string, newStatus: string) => {
    console.log(leadId, newStatus);
    set((state) => ({
      leads: state.leads.map((l) =>
        l.id === leadId ? { ...l, status: newStatus } : l
      ),
    }));

    // Llamada al backend
    fetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: newStatus }),
    });
  },

  // Asignar un agente a un Lead usando assignedToId
  assignAgentToLead: (leadId, agentId) => {
    set((state) => {
      const updatedLeads = state.leads.map(lead =>
        lead.id === leadId ? { ...lead, assignedToId: agentId } : lead
      );
      return { leads: updatedLeads };
    });

    // Llamada al backend utilizando la columna correcta
    fetch(`/api/leads/${leadId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedToId: agentId }),
    });
  },

  replaceTempMessage: (conversationId, tempId, finalMessage) => set((state) => {
    const currentMessages = state.messages[conversationId] || [];
    const updatedMessages = currentMessages.map(msg => msg.id === tempId ? finalMessage : msg);

    return {
      messages: { ...state.messages, [conversationId]: updatedMessages }
    };
  }),

  removeLead: (leadId) => set((state) => ({
    leads: state.leads.filter((lead) => lead.id !== leadId)
  })),
}));