import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, badRequest, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpCompany.findUnique({
    where: { id: params.id },
    include: {
      _count: { select: { users: true, branches: true } },
    },
  });
  if (!item) return notFound('Company not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpCompany.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Company not found');

  const body = await getBody(request);
  const { name, email, phone, address, city, country, taxNumber, subscriptionPlan, status } = body;

  const data: Record<string, unknown> = {};
  if (name !== undefined) data.name = name as string;
  if (email !== undefined) data.email = email;
  if (phone !== undefined) data.phone = phone;
  if (address !== undefined) data.address = address;
  if (city !== undefined) data.city = city;
  if (country !== undefined) data.country = country;
  if (taxNumber !== undefined) data.taxNumber = taxNumber;
  if (subscriptionPlan !== undefined) data.subscriptionPlan = subscriptionPlan as string;
  if (status !== undefined) data.status = status as string;

  const item = await prisma.erpCompany.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpCompany.findUnique({
    where: { id: params.id },
    include: { _count: { select: { users: true } } },
  });
  if (!existing) return notFound('Company not found');
  if (existing._count.users > 0) {
    return badRequest('Cannot delete company with active users');
  }

  await prisma.erpCompany.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
