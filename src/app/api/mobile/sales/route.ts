import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, getBody } from '@/lib/api';

// GET: Sales list with filters
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = request.nextUrl;
  const deviceId = searchParams.get('deviceId');
  const userId = searchParams.get('userId');
  const days = parseInt(searchParams.get('days') || '30');

  const where: any = {};
  if (deviceId) where.deviceId = deviceId;
  if (userId) where.userId = userId;
  if (days > 0) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    where.soldAt = { gte: d };
  }

  const sales = await prisma.erpMobileSale.findMany({
    where,
    orderBy: { soldAt: 'desc' },
    take: 200,
  });

  return ok({ items: sales, total: sales.length });
}

// PUT: Delete a user from device
export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { userId, deviceId } = body as any;

  if (!userId) return unauthorized();

  await prisma.erpMobileUser.update({
    where: { id: userId },
    data: { isActive: false, deviceId: deviceId || '' },
  });

  return ok({ success: true });
}
