import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, badRequest, getBody } from '@/lib/api';
import bcrypt from 'bcryptjs';

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { currentPassword, newPassword } = body as { currentPassword?: string; newPassword?: string };

  if (!currentPassword || !newPassword) return badRequest('Current and new password required');
  if (newPassword.length < 6) return badRequest('New password must be at least 6 characters');

  const user = await prisma.erpUser.findUnique({ where: { id: (session.user as any).id } });
  if (!user) return badRequest('User not found');

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return badRequest('Current password is incorrect');

  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.erpUser.update({
    where: { id: user.id },
    data: { password: hashed },
  });

  return ok({ success: true, message: 'Password updated successfully' });
}
