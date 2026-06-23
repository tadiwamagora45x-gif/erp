import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const users = await prisma.erpUser.findMany({
    where: { isActive: true },
    select: { id: true, name: true, email: true, role: true, department: true },
    orderBy: { name: 'asc' },
  });

  return ok(users);
}
