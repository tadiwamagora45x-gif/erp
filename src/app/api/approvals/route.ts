import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, parseListParams } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const sp = parseListParams(request.nextUrl.searchParams);
  const search = sp.search;
  const status = sp.status;
  const module_ = request.nextUrl.searchParams.get('module') || '';
  const page = sp.page || 1;
  const limit = sp.limit || 50;

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { requestNumber: { contains: search } },
      { title: { contains: search } },
      { requestorName: { contains: search } },
    ];
  }
  if (status) where.status = status;
  if (module_) where.module = module_;

  const [items, total] = await Promise.all([
    prisma.approvalRequest.findMany({
      where,
      orderBy: { requestedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { actions: { orderBy: { stepNumber: 'asc' } } },
    }),
    prisma.approvalRequest.count({ where }),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [pendingCount, approvedToday, rejectedToday] = await Promise.all([
    prisma.approvalRequest.count({ where: { status: 'Pending' } }),
    prisma.approvalRequest.count({
      where: { status: 'Approved', approvedAt: { gte: today } },
    }),
    prisma.approvalRequest.count({
      where: { status: 'Rejected', rejectedAt: { gte: today } },
    }),
  ]);

  let avgApprovalTime = 0;
  const approvedWithTimes = await prisma.approvalRequest.findMany({
    where: { status: 'Approved', approvedAt: { not: null } },
    select: { requestedAt: true, approvedAt: true },
    take: 100,
    orderBy: { approvedAt: 'desc' },
  });
  if (approvedWithTimes.length > 0) {
    const totalMinutes = approvedWithTimes.reduce((sum, r) => {
      if (r.approvedAt) {
        return sum + (r.approvedAt.getTime() - r.requestedAt.getTime()) / (1000 * 60);
      }
      return sum;
    }, 0);
    avgApprovalTime = Math.round(totalMinutes / approvedWithTimes.length);
  }

  return ok({
    items,
    total,
    page,
    limit,
    summary: {
      pending: pendingCount,
      approvedToday,
      rejectedToday,
      avgApprovalTimeMinutes: avgApprovalTime,
    },
  });
}
