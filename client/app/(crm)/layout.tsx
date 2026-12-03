// app/(crm)/layout.tsx (Server Component)
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import ClientLayoutWrapper from "../components/ClientLayoutWrapper";
import { getPublicUrl } from "@/lib/s3";
import { WhatsAppGuard } from "../components/whatsapp-guard";
import { ToastProvider } from "../components/ToastProvider";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) redirect("/login");

  // Buscamos la suscripción vinculada al tenant del usuario actual
  const subscription = await prisma.subscription.findUnique({
    where: { tenantId: session.tenantId },
    select: { status: true }
  });

  // 1. Obtener el perfil completo del usuario usando el ID de la sesión
  const rawUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true, name: true, avatar: true, email: true, phone: true, role: true, tenantId: true, isActive: true,
      tenant: {
        select: { name: true }
      }
    }
  });

  // Si por alguna razón el usuario no existe en la BD pero tiene una sesión, lo redirigimos
  if (!rawUser) redirect("/login");

  // Si no existe suscripción o el status NO es 'active', redirigimos
  // Esto incluye el caso de 'payment_pending' o si la BD devolvió null
  if (subscription?.status !== 'active') {
    redirect("/checkout");
  }

  // NUEVO: Procesar la URL pública de S3 para el avatar del usuario actual
  let currentUserAvatarUrl = null;
  if (rawUser.avatar) {
    try {
      currentUserAvatarUrl = await getPublicUrl(rawUser.avatar);
    } catch (err) {
      console.error(`Error getting public url for current user ${rawUser.id}:`, err);
    }
  }

  // Creamos el objeto final del usuario con la URL ya resuelta
  const user = {
    ...rawUser,
    avatar: currentUserAvatarUrl,
  };

  // 2. Obtener la lista del equipo desde la BD
  const rawTeam = await prisma.user.findMany({
    where: { tenantId: session.tenantId },
    select: {
      id: true,
      name: true,
      avatar: true,
      email: true,
      phone: true,
      role: true,
      tenantId: true,
      isActive: true,
      _count: {
        select: { assignedLeads: true }
      }
    },
    orderBy: { createdAt: 'desc' },
  });

  // 3. Procesar los avatares de forma segura en paralelo (igual que en tu ruta GET)
  const team = await Promise.all(
    rawTeam.map(async (member) => {
      let avatarUrl = null;

      if (member.avatar) {
        try {
          avatarUrl = await getPublicUrl(member.avatar);
        } catch (err) {
          console.error(`Error getting public url for user ${member.id}:`, err);
        }
      }

      return {
        ...member,
        avatar: avatarUrl,
        leadsCount: member._count.assignedLeads,
      };
    })
  );

  return (
    <ToastProvider>
      <ClientLayoutWrapper user={user} initialTeam={team}>
        <WhatsAppGuard>
          {children}
        </WhatsAppGuard>
      </ClientLayoutWrapper>
    </ToastProvider>
  );
}
