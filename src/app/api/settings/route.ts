import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, badRequest, getBody } from '@/lib/api';

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const settings = await prisma.erpSettings.findMany();
  const map: Record<string, string> = {};
  settings.forEach((s) => { map[s.key] = s.value; });
  return ok(map);
}

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const updates: { key: string; value: string }[] = [];

  for (const [key, value] of Object.entries(body)) {
    if (typeof value === 'string') {
      updates.push({ key, value });
      await prisma.erpSettings.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }
  }

  return ok({ success: true, updated: updates.length });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { users } = body;

  if (users) {
    const data = await prisma.erpUser.findMany({
      select: { id: true, email: true, name: true, role: true, isActive: true, phone: true, department: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return ok({ users: data });
  }

  return badRequest('Invalid request');
}
