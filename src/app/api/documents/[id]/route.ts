import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const document = await prisma.erpDocument.findUnique({
    where: { id: params.id },
  });
  if (!document) return notFound('Document not found');

  return ok(document);
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpDocument.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Document not found');

  const body = await getBody(request);
  const { entityType, entityId, description } = body;

  const document = await prisma.erpDocument.update({
    where: { id: params.id },
    data: {
      ...(entityType !== undefined && { entityType: entityType as string }),
      ...(entityId !== undefined && { entityId: entityId as string }),
      ...(description !== undefined && { description: description as string | null }),
    },
  });

  const { fileData: _, ...result } = document;
  return ok(result);
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.erpDocument.findUnique({ where: { id: params.id } });
  if (!existing) return notFound('Document not found');

  await prisma.erpDocument.delete({ where: { id: params.id } });
  return ok({ success: true });
}
