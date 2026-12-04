import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import WhatsappSimulatorClient from "./_components/WhatsappSimulatorClient";

export default async function DeveloperWhatsappPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const session = await getSession().catch(() => null);
  if (!session || session.role !== "ADMIN") {
    notFound();
  }

  const tenants = await prisma.tenant.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      whatsappConfig: {
        select: {
          phoneNumberId: true,
          wabaId: true,
          phoneNumber: true,
        },
      },
    },
  });

  return <WhatsappSimulatorClient tenants={tenants} />;
}