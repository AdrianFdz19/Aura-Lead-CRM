import { getSession } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Resend } from 'resend';
import { hash } from 'bcryptjs';
import { getPublicUrl } from "@/lib/s3";

const resend = new Resend(process.env.RESEND_API_KEY);
const mainEmail = process.env.EMAIL;

export async function GET(request: NextRequest) {
    const session = await getSession();

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const users = await prisma.user.findMany({
            where: {
                tenantId: session.tenantId,
            },
            include: {
                assignedLeads: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Procesamos los avatares de cada usuario de forma segura en paralelo
        const usersWithAvatar = await Promise.all(
            users.map(async (u) => {
                let avatarUrl = null;

                if (u.avatar) {
                    try {
                        avatarUrl = await getPublicUrl(u.avatar);
                    } catch (err) {
                        console.error(`Error getting public url for user ${u.id}:`, err);
                    }
                }

                return {
                    ...u,
                    avatar: avatarUrl,
                };
            })
        );

        return NextResponse.json(usersWithAvatar, { status: 200 });
    } catch (error) {
        console.error('Error fetching users:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }

  if (session.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Solo los administradores pueden crear nuevos agentes.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const { agentData } = body;

    const cleanName = typeof agentData?.name === 'string' ? agentData.name.trim() : '';
    const cleanEmail =
      typeof agentData?.email === 'string' ? agentData.email.trim().toLowerCase() : '';
    const cleanPhone =
      typeof agentData?.phone === 'string' && agentData.phone.trim().length > 0
        ? agentData.phone.trim()
        : null;

    if (!cleanName || !cleanEmail) {
      return NextResponse.json(
        { error: 'El nombre completo y el correo electrónico son obligatorios.' },
        { status: 400 }
      );
    }

    // 1. Validar duplicados dentro del mismo tenant antes de insertar
    const [existingByEmail, existingByPhone, existingByName] = await Promise.all([
      prisma.user.findFirst({
        where: {
          tenantId: session.tenantId,
          email: { equals: cleanEmail, mode: 'insensitive' },
        },
        select: { id: true },
      }),
      cleanPhone
        ? prisma.user.findFirst({
            where: {
              tenantId: session.tenantId,
              phone: cleanPhone,
            },
            select: { id: true },
          })
        : Promise.resolve(null),
      prisma.user.findFirst({
        where: {
          tenantId: session.tenantId,
          name: { equals: cleanName, mode: 'insensitive' },
        },
        select: { id: true },
      }),
    ]);

    if (existingByEmail) {
      return NextResponse.json(
        {
          field: 'email',
          error: 'Ya existe un agente registrado con este correo electrónico.',
        },
        { status: 409 }
      );
    }

    if (existingByPhone) {
      return NextResponse.json(
        {
          field: 'phone',
          error: 'Ya existe un agente registrado con este número de teléfono.',
        },
        { status: 409 }
      );
    }

    if (existingByName) {
      return NextResponse.json(
        {
          field: 'name',
          error: 'Ya tienes un agente registrado con este mismo nombre.',
        },
        { status: 409 }
      );
    }

    const tempPassword = Math.random().toString(36).slice(-8);
    const passwordHash = await hash(tempPassword, 10);

    const newUser = await prisma.user.create({
      data: {
        tenantId: session.tenantId,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: agentData.role === 'Admin' ? 'ADMIN' : 'AGENT',
        isActive: agentData.status === 'Active',
        passwordHash,
      },
    });

    await resend.emails.send({
      from: 'Resend <onboarding@resend.dev>',
      to: cleanEmail,
      subject: '¡Bienvenido al equipo! Tus credenciales de acceso',
      html: `
        <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #2563eb;">¡Hola, ${cleanName}!</h2>
          <p>Has sido registrado como agente. Ya puedes iniciar sesión para comenzar a gestionar tus leads.</p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Correo electrónico:</strong> ${cleanEmail}</p>
            <p style="margin: 5px 0;"><strong>Contraseña temporal:</strong> <code style="background: #e2e8f0; padding: 2px 6px; border-radius: 4px;">${tempPassword}</code></p>
          </div>
          <p style="font-size: 14px; color: #64748b;">Te recomendamos iniciar sesión y cambiar tu contraseña lo antes posible.</p>
          <a href="${process.env.NEXT_PUBLIC_URL}/login" style="display: inline-block; background-color: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 10px;">Iniciar Sesión</a>
        </div>
      `,
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor al crear el agente.' },
      { status: 500 }
    );
  }
}
