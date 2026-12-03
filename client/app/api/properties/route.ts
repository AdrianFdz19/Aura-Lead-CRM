import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import {
  propertyService,
  type Currency,
  type PropertyOperation,
  type PropertyStatus,
  type PropertyType,
} from "@/lib/propertyService";
import prisma from '@/lib/prisma';
import { getPublicUrl } from '@/lib/s3';

interface PriceCursorPayload {
  price: number;
  id: string;
}

function encodeCursor(payload: PriceCursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

function decodeCursor(rawCursor: string | null): PriceCursorPayload | null {
  if (!rawCursor) return null;
  try {
    const parsed = JSON.parse(Buffer.from(rawCursor, 'base64url').toString('utf8'));
    if (typeof parsed?.price === 'number' && typeof parsed?.id === 'string' && parsed.id.length > 0) {
      return { price: parsed.price, id: parsed.id };
    }
    return null;
  } catch {
    return null;
  }
}

const VALID_TYPES = new Set<PropertyType>(["HOUSE", "APARTMENT", "LAND"]);
const VALID_OPERATIONS = new Set<PropertyOperation>(["SALE", "RENT"]);
const VALID_CURRENCIES = new Set<Currency>(["MXN", "USD"]);
const VALID_STATUSES = new Set<PropertyStatus>([
  "AVAILABLE",
  "OCCUPIED",
  "PENDING",
]);

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

export async function POST(req: NextRequest) {
  // 1. Obtener la sesión de forma segura
  const session = await getSession();

  if (!session || !session.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isDemoMode = process.env.DEMO_MODE === "true";
  const isDemoTenant = session.tenantId === process.env.DEMO_TENANT_ID;

  if (isDemoMode || isDemoTenant) {
    return NextResponse.json(
      {
        error:
          "Creación de propiedades deshabilitada en este entorno de demostración.",
      },
      { status: 403 }
    );
  }

  // 2. Leer y validar el cuerpo de la petición
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const location =
    typeof body.location === "string" ? body.location.trim() : "";

  const price = toNullableNumber(body.price);
  const commission = toNullableNumber(body.commission) ?? 0;

  if (!title) {
    return NextResponse.json(
      { error: "El título es obligatorio." },
      { status: 400 }
    );
  }

  if (price === null || price < 0) {
    return NextResponse.json(
      { error: "El precio debe ser un número válido mayor o igual a 0." },
      { status: 400 }
    );
  }

  if (commission < 0) {
    return NextResponse.json(
      { error: "La comisión no puede ser negativa." },
      { status: 400 }
    );
  }

  const rawType = typeof body.type === "string" ? body.type.toUpperCase() : "";
  const type: PropertyType = VALID_TYPES.has(rawType as PropertyType)
    ? (rawType as PropertyType)
    : "HOUSE";

  const rawOperation =
    typeof body.operation === "string" ? body.operation.toUpperCase() : "";
  const operation: PropertyOperation = VALID_OPERATIONS.has(
    rawOperation as PropertyOperation
  )
    ? (rawOperation as PropertyOperation)
    : "SALE";

  const rawCurrency =
    typeof body.currency === "string" ? body.currency.toUpperCase() : "";
  const currency: Currency = VALID_CURRENCIES.has(rawCurrency as Currency)
    ? (rawCurrency as Currency)
    : "MXN";

  const rawStatus =
    typeof body.status === "string" ? body.status.toUpperCase() : "";
  const status: PropertyStatus = VALID_STATUSES.has(rawStatus as PropertyStatus)
    ? (rawStatus as PropertyStatus)
    : "AVAILABLE";

  const images = Array.isArray(body.images)
    ? body.images.filter((img): img is string => typeof img === "string")
    : [];

  const metadata =
    body.metadata &&
      typeof body.metadata === "object" &&
      !Array.isArray(body.metadata)
      ? (body.metadata as Record<string, unknown>)
      : {};

  // 3. Crear usando el tenantId que viene de la SESIÓN (no del cuerpo)
  try {
    const property = await propertyService.createProperty({
      title,
      description,
      location: location || "Sin ubicación especificada",
      price,
      currency,
      operation,
      type,
      status,
      commission,
      bedrooms: toNullableNumber(body.bedrooms),
      bathrooms: toNullableNumber(body.bathrooms),
      parking: toNullableNumber(body.parking),
      areaSqm: toNullableNumber(body.areaSqm),
      images,
      metadata,
      tenantId: session.tenantId,
    });

    return NextResponse.json(property, { status: 201 });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Error interno al crear propiedad";
    console.error("ERROR DETALLADO:", message);
    if (error instanceof Error && error.stack) {
      console.error("STACK:", error.stack);
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const tenantId = session.tenantId;
  const search = (searchParams.get('search') || '').trim();
  const status = searchParams.get('status');
  const type = searchParams.get('type');
  const sortPrice: 'asc' | 'desc' = searchParams.get('sortPrice') === 'asc' ? 'asc' : 'desc';
  const rawLimit = Number(searchParams.get('limit') || '20');
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;

  const rawOperation = searchParams.get('operation');
  const operation: 'SALE' | 'RENT' | undefined =
    rawOperation === 'SALE' || rawOperation === 'RENT' ? rawOperation : undefined;

  const cursor = decodeCursor(searchParams.get('cursor'));

  if (searchParams.get('cursor') && !cursor) {
    return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 });
  }

  // Condición de cursor para mantener el orden exacto sin duplicados ni saltos
  const cursorCondition = cursor
    ? sortPrice === 'desc'
      ? {
        OR: [
          { price: { lt: cursor.price } },
          { AND: [{ price: cursor.price }, { id: { lt: cursor.id } }] },
        ],
      }
      : {
        OR: [
          { price: { gt: cursor.price } },
          { AND: [{ price: cursor.price }, { id: { gt: cursor.id } }] },
        ],
      }
    : undefined;

  try {
    const rawProperties = await prisma.property.findMany({
      where: {
        tenantId,
        ...(status && { status: status as any }),
        ...(type && { type: type as any }),
        ...(operation && { operation }),
        ...(search && {
          OR: [
            { title: { contains: search, mode: 'insensitive' } },
            { location: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }),
        ...(cursorCondition && { AND: [cursorCondition] }),
      },
      orderBy: [
        { price: sortPrice },
        { id: sortPrice },
      ],
      take: limit + 1,
    });

    const hasMore = rawProperties.length > limit;
    const paginatedProperties = hasMore ? rawProperties.slice(0, limit) : rawProperties;

    const items = await Promise.all(
      paginatedProperties.map(async (p) => {
        const images =
          p.images && p.images.length > 0
            ? await Promise.all(p.images.map((imgKey) => getPublicUrl(imgKey)))
            : ['/placeholder.jpg'];

        return {
          ...p,
          images,
        };
      })
    );

    const lastItem = items[items.length - 1];
    const nextCursor =
      hasMore && lastItem
        ? encodeCursor({ price: Number(lastItem.price), id: lastItem.id })
        : null;

    return NextResponse.json({
      items,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    console.error('[GET_PROPERTIES_ERROR]', error);
    return NextResponse.json({ error: 'Failed to fetch properties' }, { status: 500 });
  }
}
