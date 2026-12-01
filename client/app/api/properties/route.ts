import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { propertyService } from '@/lib/propertyService';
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

export async function POST(req: NextRequest) {
  // 1. Obtener la sesión de forma segura
  const session = await getSession();

  if (!session || !session.tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const isDemoMode = process.env.DEMO_MODE === "true";
  const isDemoTenant = session.tenantId === process.env.DEMO_TENANT_ID;

  if (isDemoMode || isDemoTenant) {
    return NextResponse.json(
      { error: "Creación de propiedades deshabilitada en este entorno de demostración." },
      { status: 403 }
    );
  }

  // 2. Leer el cuerpo de la petición (solo los datos del formulario)
  const body = await req.json();
  /* console.log(body); */

  // 3. Crear usando el tenantId que viene de la SESIÓN (no del cuerpo)
  try {
    const property = await propertyService.createProperty({
      ...body,
      tenantId: session.tenantId, // <--- Seguridad crítica aquí
    });

    /* console.log(property); */
    return NextResponse.json(property);
  } catch (error: any) {
    console.error("ERROR DETALLADO:", error.message);
    console.error("STACK:", error.stack);
    return NextResponse.json({ error: error.message }, { status: 500 });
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
