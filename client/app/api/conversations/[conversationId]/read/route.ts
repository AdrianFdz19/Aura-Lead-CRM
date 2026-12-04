import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function PATCH(
    _req: Request,
    { params }: { params: Promise<{ conversationId: string }> }
) {
    try {
        const session = await getSession();

        if (!session || !session.tenantId) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const { conversationId } = await params;
        if (!conversationId) {
            return NextResponse.json(
                { error: "ID de conversación no proporcionado" },
                { status: 400 }
            );
        }

        const conversationFilter: any = {
            id: conversationId,
            tenantId: session.tenantId,
        };

        if (session.role === "AGENT") {
            conversationFilter.lead = {
                assignedToId: session.userId,
            };
        }

        const conversation = await prisma.conversation.findFirst({
            where: conversationFilter,
            select: { id: true, tenantId: true },
        });

        if (!conversation) {
            return NextResponse.json(
                { error: "Conversación no encontrada" },
                { status: 404 }
            );
        }

        // Una vez que agregues `isReadByAgent Boolean @default(false)` a `Message` y migres,
        // descomenta este bloque para persistir en BD:
        await prisma.message.updateMany({
            where: {
                conversationId: conversation.id,
                tenantId: conversation.tenantId,
                senderType: "LEAD",
                isReadByAgent: false,
            },
            data: {
                isReadByAgent: true,
            },
        });

        return NextResponse.json({
            ok: true,
            conversationId: conversation.id,
        });
    } catch (error) {
        console.error("Error en PATCH /read:", error);
        return NextResponse.json(
            { error: "Error al marcar conversación como leída" },
            { status: 500 }
        );
    }
}