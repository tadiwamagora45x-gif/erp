import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, notFound } from '@/lib/api';

// DELETE: Remove user from device
export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const user = await prisma.erpMobileUser.findUnique({ where: { id: params.id } });
  if (!user) return notFound('User not found');

  await prisma.erpMobileUser.update({
    where: { id: params.id },
    data: { isActive: false },
  });

  return ok({ success: true, message: `User ${user.displayName} deactivated` });
}
