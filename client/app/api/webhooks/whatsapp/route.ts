import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import Pusher from "pusher";

const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
});

// 1. VERIFICACIÓN (GET): Meta llama a esto para validar tu URL
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

function extractMessageText(messageData: any): string {
  if (typeof messageData?.text?.body === "string" && messageData.text.body.trim()) {
    return messageData.text.body.trim();
  }
  if (messageData?.type) {
    return `[${messageData.type}]`;
  }
  return "[mensaje sin texto]";
}

// 2. RECEPCIÓN (POST): Meta o el Dev Simulator envían eventos aquí
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { status: "error", message: "Cuerpo JSON inválido" },
        { status: 400 }
      );
    }

    console.log("Webhook recibido:", JSON.stringify(body, null, 2));

    const entry = body.entry?.[0];
    const value = entry?.changes?.[0]?.value ?? body.value;
    const metadata = value?.metadata;

    if (!metadata?.phone_number_id) {
      return NextResponse.json({
        status: "ok",
        event: "ignored",
        reason: "Sin metadata.phone_number_id",
      });
    }

    // 1. Identificar el Tenant por phoneNumberId
    const config = await prisma.whatsappConfig.findFirst({
      where: { phoneNumberId: String(metadata.phone_number_id) },
    });

    if (!config) {
      return NextResponse.json(
        {
          status: "error",
          message: `Tenant no encontrado para phone_number_id: ${metadata.phone_number_id}`,
        },
        { status: 404 }
      );
    }

    // --- CASO A: ACTUALIZACIÓN DE ESTADO (sent / delivered / read) ---
    const statusData = value?.statuses?.[0];
    if (statusData?.id && statusData?.status) {
      const metaMessageId = String(statusData.id);
      const newStatus = String(statusData.status);

      const existingMsg = await prisma.message.findFirst({
        where: {
          metaMessageId,
          tenantId: config.tenantId,
        },
      });

      if (!existingMsg) {
        return NextResponse.json({
          status: "ok",
          event: "status_ignored",
          reason: `No se encontró mensaje con metaMessageId ${metaMessageId} en el tenant`,
        });
      }

      const updatedMessage = await prisma.message.update({
        where: { id: existingMsg.id },
        data: { status: newStatus },
      });

      await pusher.trigger(
        `tenant-${config.tenantId}`,
        "message-status-update",
        {
          messageId: updatedMessage.id,
          conversationId: updatedMessage.conversationId,
          status: newStatus,
        }
      );

      return NextResponse.json({
        status: "ok",
        event: "status_update",
        tenantId: config.tenantId,
        messageId: updatedMessage.id,
        metaMessageId,
        newStatus,
      });
    }

    // --- CASO B: MENSAJE ENTRANTE DE UN LEAD ---
    const messageData = value?.messages?.[0];
    const contactData = value?.contacts?.[0];

    if (!messageData) {
      return NextResponse.json({
        status: "ok",
        event: "ignored",
        reason: "Sin arreglo messages en payload",
      });
    }

    const waId = String(contactData?.wa_id || messageData?.from || "").trim();
    if (!waId) {
      return NextResponse.json({
        status: "ok",
        event: "ignored",
        reason: "Sin wa_id ni from en payload",
      });
    }

    const incomingText = extractMessageText(messageData);
    const contactName =
      contactData?.profile?.name?.trim() || `WhatsApp ${waId}`;
    const timestampMs = messageData?.timestamp
      ? Number(messageData.timestamp) * 1000
      : Date.now();
    const messageDate = Number.isFinite(timestampMs)
      ? new Date(timestampMs)
      : new Date();

    // 2. Identificar o crear el Lead aislado por (tenantId, waId)
    const lead = await prisma.lead.upsert({
      where: {
        tenantId_waId: {
          tenantId: config.tenantId,
          waId,
        },
      },
      update: {
        ...(contactData?.profile?.name?.trim()
          ? { name: contactData.profile.name.trim() }
          : {}),
        lastMessage: incomingText,
      },
      create: {
        waId,
        name: contactName,
        tenantId: config.tenantId,
        phone: waId,
        lastMessage: incomingText,
        status: "nuevo",
      },
    });

    // 3. Identificar o crear la Conversación del Lead dentro del Tenant
    const conversation = await prisma.conversation.upsert({
      where: { leadId: lead.id },
      update: {
        lastMessageAt: messageDate,
        isOpen: true,
        tenantId: config.tenantId,
      },
      create: {
        tenantId: config.tenantId,
        leadId: lead.id,
        lastMessageAt: messageDate,
        isOpen: true,
      },
    });

    // 4. Guardar mensaje si no existe previamente (idempotencia por metaMessageId)
    const metaMessageId = messageData.id ? String(messageData.id) : null;
    const existingMessage = metaMessageId
      ? await prisma.message.findUnique({ where: { metaMessageId } })
      : null;

    if (existingMessage) {
      return NextResponse.json({
        status: "ok",
        event: "duplicate_message",
        tenantId: config.tenantId,
        messageId: existingMessage.id,
        metaMessageId,
      });
    }

    const newMessage = await prisma.message.create({
      data: {
        tenantId: config.tenantId,
        conversationId: conversation.id,
        messageText: incomingText,
        metaMessageId,
        senderType: "LEAD",
        createdAt: messageDate,
      },
    });

    // 5. Emitir evento en tiempo real vía Pusher
    await pusher.trigger(`tenant-${config.tenantId}`, "new-message", {
      message: newMessage,
      conversation: {
        id: conversation.id,
        lastMessageAt: conversation.lastMessageAt,
      },
      lead: {
        id: lead.id,
        name: lead.name,
        lastMessage: incomingText,
        priority: lead.priority,
        status: lead.status,
      },
    });

    return NextResponse.json({
      status: "ok",
      event: "inbound_message",
      tenantId: config.tenantId,
      leadId: lead.id,
      conversationId: conversation.id,
      messageId: newMessage.id,
      metaMessageId,
    });
  } catch (err) {
    console.error("Error procesando webhook de WhatsApp:", err);
    return NextResponse.json(
      {
        status: "error",
        message:
          err instanceof Error ? err.message : "Error interno en webhook",
      },
      { status: 500 }
    );
  }
}