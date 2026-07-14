import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, badRequest, created, ok, getBody, parseListParams } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const sp = parseListParams(request.nextUrl.searchParams);
  const search = sp.search;
  const entityType = request.nextUrl.searchParams.get('entityType');
  const entityId = request.nextUrl.searchParams.get('entityId');
  const sort = sp.sort || 'createdAt';
  const order = sp.order || 'desc';
  const page = sp.page || 1;
  const limit = sp.limit || 50;
  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { fileName: { contains: search } },
      { description: { contains: search } },
    ];
  }
  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = entityId;

  const orderBy: Record<string, 'asc' | 'desc'> = {};
  orderBy[sort] = order;

  const [items, total] = await Promise.all([
    prisma.erpDocument.findMany({
      where,
      orderBy: orderBy as any,
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        entityType: true,
        entityId: true,
        description: true,
        uploadedBy: true,
        createdAt: true,
        companyId: true,
      },
    }),
    prisma.erpDocument.count({ where }),
  ]);

  return ok({ items, total, page, limit });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { fileName, fileType, fileSize, fileData, entityType, entityId, description } = body;
  if (!fileName || !fileType || !fileData || !entityType) return badRequest('File name, type, data and entity type required');

  const user = session.user as { name?: string; email?: string } | undefined;
  const uploadedBy = user?.name || user?.email || 'Unknown';

  const document = await prisma.erpDocument.create({
    data: {
      fileName: fileName as string,
      fileType: fileType as string,
      fileSize: parseInt(fileSize as string) || 0,
      fileData: fileData as string,
      entityType: entityType as string,
      entityId: entityId as string || '',
      description: description as string | undefined,
      uploadedBy,
    },
  });

  const { fileData: _, ...result } = document;
  return created(result);
}
