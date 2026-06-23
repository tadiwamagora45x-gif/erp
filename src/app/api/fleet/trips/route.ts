import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');

  const where: any = {};
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { source: { contains: search } },
      { destination: { contains: search } },
      { truckPlate: { contains: search } },
      { driverName: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const items = await prisma.fleetTrip.findMany({
    where,
    orderBy: { scheduledDate: 'desc' },
  });

  return ok({ items });
}
