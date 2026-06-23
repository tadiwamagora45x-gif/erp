import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const [
    totalLeads,
    qualifiedLeads,
    convertedLeads,
    totalOpportunities,
    oppsByStage,
    leadsBySource,
    wonOpps,
    pipelineOpps,
    lostOpps,
    overdueTasks,
  ] = await Promise.all([
    prisma.erpLead.count(),
    prisma.erpLead.count({ where: { status: 'Qualified' } }),
    prisma.erpLead.count({ where: { status: 'Converted' } }),
    prisma.erpOpportunity.count(),
    prisma.erpOpportunity.groupBy({
      by: ['stage'],
      _count: { id: true },
      _sum: { estimatedValue: true },
    }),
    prisma.erpLead.groupBy({
      by: ['source'],
      _count: { id: true },
      _sum: { estimatedValue: true },
    }),
    prisma.erpOpportunity.groupBy({
      by: ['assignedToUserId'],
      where: { stage: 'Won', assignedToUserId: { not: null } },
      _sum: { estimatedValue: true },
      orderBy: { _sum: { estimatedValue: 'desc' } },
      take: 5,
    }),
    prisma.erpOpportunity.findMany({
      where: { stage: { notIn: ['Won', 'Lost'] } },
      select: { estimatedValue: true },
    }),
    prisma.erpOpportunity.findMany({
      where: { stage: 'Lost' },
      select: { estimatedValue: true },
    }),
    prisma.erpTask.count({
      where: { status: { not: 'Completed' }, dueDate: { lt: new Date() } },
    }),
  ]);

  const wonValue = wonOpps.reduce((sum: number, o) => sum + Number(o._sum.estimatedValue || 0), 0);
  const lostValue = lostOpps.reduce((sum: number, o) => sum + Number(o.estimatedValue || 0), 0);
  const pipelineValue = pipelineOpps.reduce((sum: number, o) => sum + Number(o.estimatedValue || 0), 0);
  const activeOpps = pipelineOpps.length;

  const conversionRate = totalLeads > 0 ? (convertedLeads / totalLeads) * 100 : 0;
  const avgDealSize = activeOpps > 0 ? pipelineValue / activeOpps : 0;

  const oppsByStageFormatted = oppsByStage.map((s) => ({
    stage: s.stage,
    count: s._count.id,
    totalValue: Number(s._sum.estimatedValue || 0),
  }));

  const leadsBySourceFormatted = leadsBySource.map((s) => ({
    source: s.source,
    count: s._count.id,
    totalValue: Number(s._sum.estimatedValue || 0),
  }));

  const topSalespeopleUserIds = wonOpps.filter((o) => o.assignedToUserId).map((o) => o.assignedToUserId as string);
  const users = topSalespeopleUserIds.length > 0
    ? await prisma.erpUser.findMany({
        where: { id: { in: topSalespeopleUserIds } },
        select: { id: true, name: true },
      })
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const topSalespeople = wonOpps
    .filter((o) => o.assignedToUserId)
    .map((o) => ({
      userId: o.assignedToUserId,
      userName: userMap.get(o.assignedToUserId as string) || 'Unknown',
      wonValue: Number(o._sum.estimatedValue || 0),
    }));

  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const convertedLeadsData = await prisma.erpLead.findMany({
    where: {
      status: 'Converted',
      convertedAt: { gte: twelveMonthsAgo },
    },
    select: { convertedAt: true },
    orderBy: { convertedAt: 'asc' },
  });

  const monthlyGroups: Record<string, number> = {};
  for (let i = 0; i < 12; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyGroups[key] = 0;
  }

  for (const lead of convertedLeadsData) {
    if (lead.convertedAt) {
      const d = new Date(lead.convertedAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyGroups[key] !== undefined) {
        monthlyGroups[key]++;
      }
    }
  }

  const monthlyConversions = Object.entries(monthlyGroups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));

  return ok({
    totalLeads,
    qualifiedLeads,
    conversionRate: Math.round(conversionRate * 100) / 100,
    totalOpportunities,
    pipelineValue,
    wonValue,
    lostValue,
    avgDealSize: Math.round(avgDealSize * 100) / 100,
    leadsBySource: leadsBySourceFormatted,
    oppsByStage: oppsByStageFormatted,
    monthlyConversions,
    topSalespeople,
    overdueTasks,
  });
}
