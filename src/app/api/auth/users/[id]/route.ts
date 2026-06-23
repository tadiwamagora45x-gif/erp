import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();
  if ((session.user as any).role !== 'admin') return unauthorized();

  const existing = await prisma.erpUser.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('User not found');

  const body = await getBody(request);
  const { role, isActive } = body;

  const user = await prisma.erpUser.update({
    where: { id: params.id },
    data: {
      ...(role !== undefined && { role: role as string }),
      ...(isActive !== undefined && { isActive: isActive as boolean }),
    },
    select: { id: true, email: true, name: true, role: true, isActive: true, department: true, createdAt: true },
  });

  return ok(user);
}
