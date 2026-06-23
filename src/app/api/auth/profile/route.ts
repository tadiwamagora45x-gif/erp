import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, badRequest, getBody } from '@/lib/api';

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const user = await prisma.erpUser.findUnique({
    where: { id: (session.user as any).id },
    select: { id: true, email: true, name: true, role: true, avatar: true, phone: true, department: true, isActive: true, createdAt: true },
  });

  if (!user) return notFound('User not found');
  return ok(user);
}

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { name, phone, department, avatar } = body;

  const user = await prisma.erpUser.update({
    where: { id: (session.user as any).id },
    data: {
      ...(name !== undefined && { name: name as string }),
      ...(phone !== undefined && { phone: phone as string }),
      ...(department !== undefined && { department: department as string }),
      ...(avatar !== undefined && { avatar: avatar as string }),
    },
    select: { id: true, email: true, name: true, role: true, avatar: true, phone: true, department: true, isActive: true },
  });

  return ok(user);
}
