export interface Message {
  id: string;
  conversationId: string;
  messageText: string;
  senderType: 'LEAD' | 'AGENT' | 'SYSTEM' | string;
  status?: 'sent' | 'delivered' | 'read' | string;
  isReadByAgent?: boolean;
  createdAt?: string | Date | null;
}