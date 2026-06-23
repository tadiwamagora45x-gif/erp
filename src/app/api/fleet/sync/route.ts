import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, badRequest } from '@/lib/api';
import { syncAllFleetData } from '@/lib/fleet/connector';

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const result = await syncAllFleetData(prisma);
    return ok({ success: true, ...result });
  } catch (error: any) {
    return badRequest(`Sync failed: ${error.message || 'Unknown error'}`);
  }
}
