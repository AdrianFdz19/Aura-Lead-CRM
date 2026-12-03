import { NextRequest, NextResponse } from 'next/server';
import prisma from "@/lib/prisma";
import { getPublicUrl } from "@/lib/s3";
import { getSession } from '@/lib/auth';

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
};

const ALLOWED_OPERATIONS = new Set(["SALE", "RENT"]);
const ALLOWED_TYPES = new Set(["HOUSE", "APARTMENT", "LAND"]);
const ALLOWED_STATUSES = new Set(["AVAILABLE", "PENDING", "OCCUPIED"]);
const ALLOWED_CURRENCIES = new Set(["MXN", "USD"]);

function sanitizeS3Keys(rawImages: unknown, tenantId: string): string[] {
  if (!Array.isArray(rawImages)) return [];

  const uniqueKeys = new Set<string>();

  for (const entry of rawImages) {
    if (typeof entry !== "string") continue;
    const trimmed = entry.trim();
    if (!trimmed || trimmed === "/placeholder.jpg") continue;

    // Si alguien mandó una URL completa en vez de la key, intentamos extraer desde `tenants/`
    let key = trimmed;
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const tenantMarker = `tenants/${tenantId}/`;
      const idx = trimmed.indexOf(tenantMarker);
      if (idx === -1) continue;
      key = decodeURIComponent(trimmed.slice(idx).split("?")[0]);
    }

    // Asegurar que la key pertenezca al tenant actual
    if (!key.startsWith(`tenants/${tenantId}/`)) continue;
    uniqueKeys.add(key);
  }

  return Array.from(uniqueKeys);
}

function toNullableInt(val: unknown): number | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const parsed = Number.parseInt(String(val), 10);
  return Number.isNaN(parsed) ? null : Math.max(0, parsed);
}

function toNullableFloat(val: unknown): number | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const parsed = Number.parseFloat(String(val));
  return Number.isNaN(parsed) ? null : Math.max(0, parsed);
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Hacemos await de params antes de desestructurar el id
  const { id } = await params;
  const tenantId = session.tenantId;

  try {
    const property = await prisma.property.findFirst({
      where: {
        id: id,
        tenantId: tenantId,
      },
    });

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    // 1. Guardamos las claves originales
    const imageKeys = property.images || [];

    // 2. Resolvemos todas las URLs de forma paralela si el arreglo existe y tiene elementos
    const images = property.images && property.images.length > 0
      ? await Promise.all(
        property.images.map(async (img: string) => {
          return await getPublicUrl(img);
        })
      )
      : []; // Devolvemos un array vacío si no hay imágenes

    // 3. Construimos el objeto final, incluyendo tanto las URLs firmadas como las claves originales
    const propertyWithImages = {
      ...property,
      images,
      imageKeys, // <-- SOLUCIÓN: Añadimos las claves al objeto de respuesta
    };

    return NextResponse.json(propertyWithImages);

  } catch (error) {
    console.error("Error fetching property detail API:", error);
    return NextResponse.json({ error: 'Failed to fetch property details' }, { status: 500 });
  }
}

// Edit a property

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const tenantId = session.tenantId;
  const isDemoTenant =
    Boolean(process.env.DEMO_TENANT_ID) &&
    tenantId === process.env.DEMO_TENANT_ID;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const existing = await prisma.property.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (isDemoTenant && existing.isProtected) {
      return NextResponse.json(
        {
          error:
            "Esta propiedad es parte del catálogo demo y no puede ser modificada.",
        },
        { status: 403 }
      );
    }

    const nextKeys =
      body.images !== undefined
        ? sanitizeS3Keys(body.images, tenantId)
        : existing.images || [];

    const previousKeys = Array.isArray(existing.images) ? existing.images : [];
    const nextKeySet = new Set(nextKeys);
    const removedKeys = previousKeys.filter((k) => !nextKeySet.has(k));

    // Opcional: limpiar de S3 las keys que el usuario quitó explícitamente
    // await Promise.allSettled(removedKeys.map((key) => deleteFromS3(key)));
    void removedKeys;

    const rawOperation =
      typeof body.operation === "string" ? body.operation.toUpperCase() : undefined;
    const rawType =
      typeof body.type === "string" ? body.type.toUpperCase() : undefined;
    const rawStatus =
      typeof body.status === "string" ? body.status.toUpperCase() : undefined;
    const rawCurrency =
      typeof body.currency === "string" ? body.currency.toUpperCase() : undefined;

    const parsedPrice =
      body.price !== undefined && body.price !== ""
        ? Number.parseFloat(String(body.price))
        : undefined;
    const parsedCommission =
      body.commission !== undefined && body.commission !== ""
        ? Number.parseFloat(String(body.commission))
        : undefined;

    const updated = await prisma.property.update({
      where: { id },
      data: {
        ...(typeof body.title === "string" && body.title.trim()
          ? { title: body.title.trim() }
          : {}),
        ...(typeof body.description === "string"
          ? { description: body.description.trim() }
          : {}),
        ...(typeof body.location === "string" && body.location.trim()
          ? { location: body.location.trim() }
          : {}),
        ...(rawOperation && ALLOWED_OPERATIONS.has(rawOperation)
          ? { operation: rawOperation as "SALE" | "RENT" }
          : {}),
        ...(rawType && ALLOWED_TYPES.has(rawType)
          ? { type: rawType as "HOUSE" | "APARTMENT" | "LAND" }
          : {}),
        ...(rawStatus && ALLOWED_STATUSES.has(rawStatus)
          ? { status: rawStatus as "AVAILABLE" | "PENDING" | "OCCUPIED" }
          : {}),
        ...(rawCurrency && ALLOWED_CURRENCIES.has(rawCurrency)
          ? { currency: rawCurrency as "MXN" | "USD" }
          : {}),
        ...(parsedPrice !== undefined && !Number.isNaN(parsedPrice)
          ? { price: Math.max(0, parsedPrice) }
          : {}),
        ...(parsedCommission !== undefined && !Number.isNaN(parsedCommission)
          ? { commission: Math.min(100, Math.max(0, parsedCommission)) }
          : {}),
        ...(toNullableInt(body.bedrooms) !== undefined
          ? { bedrooms: toNullableInt(body.bedrooms) }
          : {}),
        ...(toNullableFloat(body.bathrooms) !== undefined
          ? { bathrooms: toNullableFloat(body.bathrooms) }
          : {}),
        ...(toNullableInt(body.parking) !== undefined
          ? { parking: toNullableInt(body.parking) }
          : {}),
        ...(toNullableFloat(body.areaSqm) !== undefined
          ? { areaSqm: toNullableFloat(body.areaSqm) }
          : {}),
        ...(body.metadata && typeof body.metadata === "object"
          ? {
            metadata: {
              address:
                typeof (body.metadata as Record<string, unknown>).address === "string"
                  ? ((body.metadata as Record<string, unknown>).address as string).trim() || null
                  : null,
              neighborhood:
                typeof (body.metadata as Record<string, unknown>).neighborhood === "string"
                  ? ((body.metadata as Record<string, unknown>).neighborhood as string).trim() || null
                  : null,
              city:
                typeof (body.metadata as Record<string, unknown>).city === "string"
                  ? ((body.metadata as Record<string, unknown>).city as string).trim() || null
                  : null,
            },
          }
          : {}),
        images: nextKeys,
      },
    });

    const resolvedUrls =
      nextKeys.length > 0
        ? await Promise.all(nextKeys.map((imgKey) => getPublicUrl(imgKey)))
        : [];

    return NextResponse.json(
      {
        ...updated,
        images: resolvedUrls,
        imageKeys: nextKeys,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating property detail API:", error);
    return NextResponse.json(
      { error: "Failed to update property" },
      { status: 500 }
    );
  }
}

// Delete a property
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();

  if (!session || !session.tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const tenantId = session.tenantId;
  const isDemoTenant = tenantId === process.env.DEMO_TENANT_ID;

  try {
    // 1. Verificamos que la propiedad exista y pertenezca al tenant actual
    const property = await prisma.property.findFirst({
      where: {
        id: id,
        tenantId: tenantId,
      },
    });

    if (!property) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 });
    }

    // 2. Si es cuenta demo Y la propiedad está protegida, bloqueamos la eliminación
    if (isDemoTenant && property.isProtected) {
      return NextResponse.json(
        { error: "Esta propiedad es parte del catálogo demo y no puede ser eliminada." },
        { status: 403 }
      );
    }

    // 3. Procedemos a eliminar la propiedad de la base de datos
    await prisma.property.delete({
      where: {
        id: id,
      },
    });

    // Opcional: Aquí podrías agregar un trigger de Pusher si muestras las propiedades en tiempo real en el frontend

    return NextResponse.json({ message: 'Property deleted successfully' }, { status: 200 });

  } catch (error) {
    console.error("Error deleting property API:", error);
    return NextResponse.json({ error: 'Failed to delete property' }, { status: 500 });
  }
}