import { getSession } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getPublicUrl } from "@/lib/s3";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Validar sesión de forma segura
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tenantId = session?.tenantId;

  // Lista de IDs de tus tenants demo
  const DEMO_TENANTS = [process.env.DEMO_TENANT_ID].filter(Boolean);

  if (tenantId && DEMO_TENANTS.includes(tenantId)) {
    return new Response(
      JSON.stringify({ error: "No permitido en modo demo" }),
      { status: 403 }
    );
  }

  try {
    const { id: userId } = await params;

    const isAdmin = session.role === "ADMIN";
    const isSelf = session.userId === userId;

    // Un ADMIN puede editar usuarios de su mismo tenant; un no-admin solo su propio perfil
    if (!isAdmin && !isSelf) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verificar que el usuario objetivo exista y pertenezca al mismo tenant
    const targetUser = await prisma.user.findFirst({
      where: {
        id: userId,
        tenantId: session.tenantId,
      },
      select: {
        id: true,
        passwordHash: true,
      },
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      name,
      email,
      phone,
      role,
      isActive,
      currentPassword,
      newPassword,
      avatar,
    } = body;

    const cleanName = typeof name === "string" ? name.trim() : undefined;
    const cleanEmail =
      typeof email === "string" ? email.trim().toLowerCase() : undefined;
    const cleanPhone =
      phone === undefined
        ? undefined
        : typeof phone === "string" && phone.trim().length > 0
          ? phone.trim()
          : null;

    // Validar duplicados en el mismo tenant excluyendo al propio usuario
    if (cleanEmail) {
      const duplicateEmail = await prisma.user.findFirst({
        where: {
          tenantId: session.tenantId,
          id: { not: userId },
          email: { equals: cleanEmail, mode: "insensitive" },
        },
        select: { id: true },
      });

      if (duplicateEmail) {
        return NextResponse.json(
          {
            field: "email",
            error: "Ya existe un agente registrado con este correo electrónico.",
          },
          { status: 409 }
        );
      }
    }

    if (cleanPhone) {
      const duplicatePhone = await prisma.user.findFirst({
        where: {
          tenantId: session.tenantId,
          id: { not: userId },
          phone: cleanPhone,
        },
        select: { id: true },
      });

      if (duplicatePhone) {
        return NextResponse.json(
          {
            field: "phone",
            error: "Ya existe un agente registrado con este número de teléfono.",
          },
          { status: 409 }
        );
      }
    }

    if (cleanName) {
      const duplicateName = await prisma.user.findFirst({
        where: {
          tenantId: session.tenantId,
          id: { not: userId },
          name: { equals: cleanName, mode: "insensitive" },
        },
        select: { id: true },
      });

      if (duplicateName) {
        return NextResponse.json(
          {
            field: "name",
            error: "Ya tienes un agente registrado con este mismo nombre.",
          },
          { status: 409 }
        );
      }
    }

    // Construir el objeto de datos dinámico para Prisma
    const updateData: Record<string, unknown> = {};

    if (cleanName) updateData.name = cleanName;
    if (cleanEmail) updateData.email = cleanEmail;
    if (cleanPhone !== undefined) updateData.phone = cleanPhone;
    if (avatar !== undefined) updateData.avatar = avatar;

    // Solo un ADMIN puede cambiar rol o estado de activación
    if (isAdmin) {
      if (role === "ADMIN" || role === "AGENT") {
        if (isSelf && role !== "ADMIN") {
          return NextResponse.json(
            { error: "No puedes quitar tu propio rol de administrador." },
            { status: 400 }
          );
        }
        updateData.role = role;
      }

      if (typeof isActive === "boolean") {
        if (isSelf && !isActive) {
          return NextResponse.json(
            { error: "No puedes desactivar tu propia cuenta." },
            { status: 400 }
          );
        }
        updateData.isActive = isActive;
      }
    }

    // Si el usuario intenta cambiar la contraseña, debemos validarla
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json(
          {
            error:
              "Debes proporcionar tu contraseña actual para establecer una nueva.",
          },
          { status: 400 }
        );
      }

      if (!targetUser.passwordHash) {
        return NextResponse.json(
          { error: "Usuario no encontrado." },
          { status: 404 }
        );
      }

      const isPasswordValid = await bcrypt.compare(
        currentPassword,
        targetUser.passwordHash
      );

      if (!isPasswordValid) {
        return NextResponse.json(
          { error: "La contraseña actual es incorrecta." },
          { status: 400 }
        );
      }

      const saltRounds = 10;
      updateData.passwordHash = await bcrypt.hash(newPassword, saltRounds);
    }

    // Ejecutar la actualización en la base de datos con Prisma
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        role: true,
        tenantId: true,
        isActive: true,
      },
    });

    let avatarUrl: string | null = null;
    if (updatedUser.avatar) {
      try {
        avatarUrl = await getPublicUrl(updatedUser.avatar);
      } catch (err) {
        console.error(
          `Error getting public url for user ${updatedUser.id}:`,
          err
        );
      }
    }

    const userWithAvatar = {
      ...updatedUser,
      avatar: avatarUrl,
    };

    return NextResponse.json(
      {
        message: "Perfil actualizado exitosamente",
        user: userWithAvatar,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Error updating user profile:", error);

    const prismaError = error as { code?: string };
    if (prismaError.code === "P2002") {
      return NextResponse.json(
        {
          field: "email",
          error: "El correo electrónico ya está registrado por otro usuario.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    // 1. Validar sesión de forma segura
    const session = await getSession();

    if (!session || !session.tenantId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Solamente el ADMIN puede ejecutar esta accion
    if (session.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id: userId } = await params;

        if (!userId) {
            return NextResponse.json({ error: 'ID de usuario no proporcionado' }, { status: 400 });
        }

        // 2. Verificar que el usuario existe y pertenece al mismo tenant (¡con await!)
        const userToEliminate = await prisma.user.findFirst({
            where: {
                id: userId,
                tenantId: session.tenantId, // Blindaje multi-tenant
            },
        });

        if (!userToEliminate) {
            return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
        }

        // Evitar que el admin se borre a sí mismo por accidente
        if (userToEliminate.id === session.userId) {
            return NextResponse.json({ error: 'No puedes eliminar tu propia cuenta de administrador' }, { status: 400 });
        }

        // 3. Liberar los leads asignados a este agente (poner assignedToId en null)
        await prisma.lead.updateMany({
            where: { assignedToId: userId },
            data: { assignedToId: null },
        });

        // 4. Eliminar al usuario definitivamente
        await prisma.user.delete({
            where: { id: userId },
        });

        return NextResponse.json({ message: 'Agente eliminado exitosamente y leads liberados' }, { status: 200 });

    } catch (error) {
        console.error("Error al eliminar usuario:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
};

