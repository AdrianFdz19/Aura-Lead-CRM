import {
  PrismaClient,
  Prisma,
  Role,
  PropertyStatus,
  PropertyType,
} from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import "dotenv/config";
import bcrypt from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Iniciando siembra de datos (Seed) para Inmobiliaria Elite...");

  const agentPassword = process.env.DEMO_AGENT_PASSWORD;
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD;
  if (!agentPassword) {
    throw new Error("Missing DEMO_AGENT_PASSWORD in environment variables.");
  }

  if (!adminPassword) {
    throw new Error("Missing DEMO_ADMIN_PASSWORD in environment variables.");
  }

  // 1. Crear o actualizar el Tenant Demo
  const tenantSlug = "inmobiliaria-elite";
  const tenant = await prisma.tenant.upsert({
    where: { slug: tenantSlug },
    update: {
      name: "Inmobiliaria Elite",
      isActive: true,
    },
    create: {
      name: "Inmobiliaria Elite",
      slug: tenantSlug,
      isActive: true,
    },
  });

  console.log(`✅ Tenant asegurado: ${tenant.name} (${tenant.id})`);

  // 2. Asegurar suscripción activa para evitar redirecciones a /checkout
  await prisma.subscription.upsert({
    where: { tenantId: tenant.id },
    update: {
      plan: "basic",
      status: "active",
    },
    create: {
      tenantId: tenant.id,
      plan: "basic",
      status: "active",
      stripeCustomerId: null,
    },
  });

  console.log("✅ Suscripción activa asegurada para el tenant demo.");

  // 3. Crear o actualizar únicamente el usuario AGENT para la demo de reclutadores
  const brokerPasswordHash = await bcrypt.hash(agentPassword, 10);
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  // Usuario AGENT (para reclutadores)
  await prisma.user.upsert({
    where: { email: "juan@elite.com" },
    update: {
      name: "Juan Broker",
      passwordHash: brokerPasswordHash,
      role: Role.AGENT,
      tenantId: tenant.id,
      isActive: true,
    },
    create: {
      tenantId: tenant.id,
      name: "Juan Broker",
      email: "juan@elite.com",
      passwordHash: brokerPasswordHash,
      role: Role.AGENT,
      isActive: true,
    },
  });

  // Usuario ADMIN (conservado, pero con contraseña rotada desde env)
  await prisma.user.upsert({
    where: { email: "admin@elite.com" },
    update: {
      name: "Admin Principal",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      tenantId: tenant.id,
      isActive: true,
    },
    create: {
      tenantId: tenant.id,
      name: "Admin Principal",
      email: "admin@elite.com",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  console.log("✅ Usuario AGENT de demo asegurado (juan@elite.com).");

  // 4. Limpiar propiedades previas del tenant demo para que el seed sea idempotente
  await prisma.property.deleteMany({
    where: { tenantId: tenant.id },
  });

  // 5. Insertar Propiedades de ejemplo para la demo
  const sampleProperties = [
    {
      title: "Casa en Lomas de Angelópolis",
      description:
        "Moderna residencia de 3 recámaras, acabados de lujo, alberca climatizada y seguridad 24/7.",
      price: new Prisma.Decimal(5500000.0),
      location: "Puebla / Lomas de Angelópolis",
      status: PropertyStatus.AVAILABLE,
      type: PropertyType.HOUSE,
      images: ["tenants/9ab2db2f-7595-4bf7-b81b-6817f52792da/properties/6312cc85-8c74-4f49-ac00-59407e8c4f40-1795119854202"],
      isProtected: true,
    },
    {
      title: "Departamento Céntrico de Lujo",
      description:
        "Espectacular departamento amueblado con vista panorámica, 2 recámaras y amenidades exclusivas.",
      price: new Prisma.Decimal(2800000.0),
      location: "Centro, Xalapa, Ver.",
      status: PropertyStatus.AVAILABLE,
      type: PropertyType.APARTMENT,
      images: ["tenants/9ab2db2f-7595-4bf7-b81b-6817f52792da/properties/bf21642c-e545-4d95-a6cd-179546fb4748-1795119669794"],
      isProtected: true,
    },
  ];

  for (const prop of sampleProperties) {
    await prisma.property.create({
      data: {
        tenantId: tenant.id,
        ...prop,
      },
    });
  }

  console.log("✅ Propiedades de prueba insertadas exitosamente.");
  console.log("🚀 ¡Seed completado con éxito mediante el adaptador de PG!");
}

main()
  .catch((e) => {
    console.error("❌ Error durante el seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });