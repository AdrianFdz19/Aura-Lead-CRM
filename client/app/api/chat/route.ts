// app/api/chat/route.ts
import { getOpenAIClient } from "@/lib/ai";
import { getSession } from "@/lib/auth";
import { propertyService } from "@/lib/propertyService";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    // 1. Obtener la sesión de forma segura
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.tenantId;

    const isDemoMode = process.env.DEMO_MODE === "true";
    const isDemoTenant = tenantId === process.env.DEMO_TENANT_ID;

    if (isDemoMode || isDemoTenant) {
        return NextResponse.json(
            {
                error: "Live AI generation is disabled in this public demo environment. Please check the demo video for this feature.",
                code: "LIVE_AI_DISABLED_DEMO",
            },
            { status: 403 }
        );
    }

    // Obtener cliente dinámico según el tenant
    const { client, model } = await getOpenAIClient(tenantId);

    try {
        const { message, history } = await req.json();
        const tenantId = session.tenantId;
        const MAX_HISTORY: string = "10" as string;

        // 1. Buscamos propiedades relevantes para el mensaje
        const properties: any = await propertyService.searchProperties(tenantId, message);

        // 2. Formateamos las propiedades como texto para el LLM
        const context = properties.length > 0
            ? properties.map((p: any) => `- ${p.title}: ${p.description}. Precio: $${p.price}. Ubicación: ${p.location}`).join('\n')
            : "No se encontraron propiedades que coincidan con la búsqueda.";

        const recentHistory = history.slice(-MAX_HISTORY, -1);

        // Mapeas el historial
        const formattedHistory = recentHistory.map((m: any) => ({
            role: m.role,
            content: m.content
        }));

        // 1. Llamada básica a OpenAI
        const completion = await client.chat.completions.create({
            model: model,
            messages: [
                {
                    role: "system",
                    content: `Eres un asistente inmobiliario. Usa estrictamente el siguiente contexto de propiedades para responder: \n${context}. Si la información no está en el contexto, indica amablemente que no tienes detalles sobre eso, pero nunca inventes datos.`
                },
                ...formattedHistory,
                { role: "user", content: message }
            ],
        });

        const reply = completion.choices[0].message.content;

        // 2. Devolvemos la respuesta
        return NextResponse.json({ reply });
    } catch (error) {
        console.error("Error en chat API:", error);
        return NextResponse.json({ error: "Error procesando el mensaje" }, { status: 500 });
    }
}