import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

function formatYearMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const [totalVehicles, activeVehicles, maintenanceCount, deliveriesCompleted] =
    await Promise.all([
      prisma.fleetVehicle.count(),
      prisma.fleetVehicle.count({ where: { status: 'Active' } }),
      prisma.fleetMaintenance.count(),
      prisma.fleetDelivery.count({ where: { status: 'Completed' } }),
    ]);

  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const fuelLogs = await prisma.fleetFuelLog.findMany({
    where: {
      date: { not: null },
    },
    select: { date: true, cost: true },
  });

  let monthlyFuelSpend = 0;
  const fuelMonthly: Record<string, number> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    fuelMonthly[formatYearMonth(d)] = 0;
  }

  for (const log of fuelLogs) {
    if (!log.date) continue;
    const d = new Date(log.date);
    if (isNaN(d.getTime())) continue;
    const key = formatYearMonth(d);
    const cost = Number(log.cost) || 0;
    if (fuelMonthly[key] !== undefined) {
      fuelMonthly[key] += cost;
    }
    if (d >= startOfMonth) {
      monthlyFuelSpend += cost;
    }
  }

  const fuelTrend = Object.entries(fuelMonthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, cost]) => ({ month, cost: Math.round(cost * 100) / 100 }));

  const maintenanceRecords = await prisma.fleetMaintenance.findMany({
    where: {
      completedDate: { not: null },
    },
    select: { completedDate: true, cost: true },
  });

  let monthlyMaintenanceCost = 0;
  const maintenanceMonthly: Record<string, number> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    maintenanceMonthly[formatYearMonth(d)] = 0;
  }

  for (const m of maintenanceRecords) {
    if (!m.completedDate) continue;
    const d = new Date(m.completedDate);
    if (isNaN(d.getTime())) continue;
    const key = formatYearMonth(d);
    const cost = Number(m.cost) || 0;
    if (maintenanceMonthly[key] !== undefined) {
      maintenanceMonthly[key] += cost;
    }
    if (d >= startOfMonth) {
      monthlyMaintenanceCost += cost;
    }
  }

  const maintenanceTrend = Object.entries(maintenanceMonthly)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, cost]) => ({ month, cost: Math.round(cost * 100) / 100 }));

  return ok({
    totalVehicles,
    activeVehicles,
    maintenanceCount,
    monthlyFuelSpend: Math.round(monthlyFuelSpend * 100) / 100,
    monthlyMaintenanceCost: Math.round(monthlyMaintenanceCost * 100) / 100,
    deliveriesCompleted,
    fuelTrend,
    maintenanceTrend,
  });
}
