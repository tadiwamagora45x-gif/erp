import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpWarehouse.findUnique({
    where: { id: params.id },
    include: {
      bins: { orderBy: { code: 'asc' } },
      _count: { select: { stocks: true } },
    },
  });
  if (!item) return notFound('Warehouse not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpWarehouse.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Warehouse not found');

  const body = await getBody(request);
  const { name, address, code, isActive } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name as string;
  if (address !== undefined) data.address = address;
  if (code !== undefined) data.code = code as string;
  if (isActive !== undefined) data.isActive = Boolean(isActive);

  const item = await prisma.erpWarehouse.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpWarehouse.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Warehouse not found');

  await prisma.erpWarehouse.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
