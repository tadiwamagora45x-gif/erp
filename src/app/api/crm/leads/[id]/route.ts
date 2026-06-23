import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.erpLead.findUnique({ where: { id: params.id } });
  if (!item) return notFound('Lead not found');
  return ok(item);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpLead.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Lead not found');

  const body = await getBody(request);
  const { companyName, contactPerson, email, phone, city, source, estimatedValue, assignedToUserId, notes, status } = body;

  const data: Record<string, unknown> = {};
  if (companyName !== undefined) data.companyName = companyName;
  if (contactPerson !== undefined) data.contactPerson = contactPerson;
  if (email !== undefined) data.email = email;
  if (phone !== undefined) data.phone = phone;
  if (city !== undefined) data.city = city;
  if (source !== undefined) data.source = source;
  if (estimatedValue !== undefined) data.estimatedValue = parseFloat(estimatedValue as string);
  if (assignedToUserId !== undefined) data.assignedToUserId = assignedToUserId;
  if (notes !== undefined) data.notes = notes;
  if (status !== undefined) data.status = status;

  const item = await prisma.erpLead.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpLead.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Lead not found');

  await prisma.erpLead.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
