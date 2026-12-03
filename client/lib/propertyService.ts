// lib/propertyService.ts
import prisma from "./prisma";
import { generateEmbedding } from "./ai";

export type PropertyOperation = "SALE" | "RENT";
export type Currency = "MXN" | "USD";
export type PropertyType = "HOUSE" | "APARTMENT" | "LAND";
export type PropertyStatus = "AVAILABLE" | "OCCUPIED" | "PENDING";

export interface CreatePropertyInput {
  tenantId: string;
  title: string;
  description: string;
  type: PropertyType;
  operation?: PropertyOperation;
  status?: PropertyStatus;
  price: number;
  currency?: Currency;
  location: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  parking?: number | null;
  areaSqm?: number | null;
  images?: string[];
  commission?: number;
  metadata?: Record<string, unknown>;
}

export const getPropertiesByTenant = async (tenantId: string) => {
  return await prisma.property.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
  });
};

export const propertyService = {
  async createProperty(data: CreatePropertyInput) {
    const operation: PropertyOperation = data.operation ?? "SALE";
    const currency: Currency = data.currency ?? "MXN";
    const status: PropertyStatus = data.status ?? "AVAILABLE";
    const commission = data.commission ?? 0;
    const images = data.images ?? [];
    const metadataJson = JSON.stringify(data.metadata ?? {});

    const bedrooms = data.bedrooms ?? null;
    const bathrooms = data.bathrooms ?? null;
    const parking = data.parking ?? null;
    const areaSqm = data.areaSqm ?? null;

    // 1. Generamos el vector antes de guardar
    const embedding = await generateEmbedding(
      `${data.title} - ${data.description} - ${data.location}`,
      data.tenantId
    );
    const vectorLiteral = `[${embedding.join(",")}]`;

    // 2. Insertamos con los tipos/enums y columnas nuevas del MVP
    const rows = await prisma.$queryRaw<Array<Record<string, unknown>>>`
      INSERT INTO "properties" (
        "id",
        "title",
        "description",
        "price",
        "currency",
        "operation",
        "type",
        "location",
        "bedrooms",
        "bathrooms",
        "parking",
        "area_sqm",
        "images",
        "status",
        "commission",
        "metadata",
        "embedding",
        "tenant_id",
        "leads"
      )
      VALUES (
        gen_random_uuid(),
        ${data.title},
        ${data.description},
        ${data.price}::decimal,
        ${currency}::"Currency",
        ${operation}::"PropertyOperation",
        ${data.type}::"PropertyType",
        ${data.location},
        ${bedrooms}::integer,
        ${bathrooms}::decimal,
        ${parking}::integer,
        ${areaSqm}::decimal,
        ${images}::text[],
        ${status}::"PropertyStatus",
        ${commission}::decimal,
        ${metadataJson}::jsonb,
        ${vectorLiteral}::vector,
        ${data.tenantId}::uuid,
        0
      )
      RETURNING *
    `;

    return rows[0];
  },

  async searchProperties(tenantId: string, queryText: string) {
    const queryEmbedding = await generateEmbedding(queryText, tenantId);
    const vectorQuery = `[${queryEmbedding.join(",")}]`;

    const results = await prisma.$queryRaw`
      SELECT id, title, description, price, currency, operation, type, location,
             bedrooms, bathrooms, parking, area_sqm, status,
             (embedding <-> ${vectorQuery}::vector) as distance
      FROM "properties"
      WHERE "tenant_id" = ${tenantId}::uuid
      ORDER BY distance ASC
      LIMIT 3;
    `;

    return results;
  },
};