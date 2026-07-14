import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok } from '@/lib/api';

function formatYearMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  let totalVehicles = 0;
  let activeVehicles = 0;
  let maintenanceCount = 0;
  let deliveriesCompleted = 0;

  try { totalVehicles = await prisma.fleetVehicle.count(); } catch(e: any) { console.error('vehicles count:', e.message); }
  try { activeVehicles = await prisma.fleetVehicle.count({ where: { status: 'Active' } }); } catch(e: any) { console.error('active vehicles:', e.message); }
  try { maintenanceCount = await prisma.fleetMaintenance.count(); } catch(e: any) { console.error('maintenance count:', e.message); }
  try { deliveriesCompleted = await prisma.fleetDelivery.count({ where: { status: 'Delivered' } }); } catch(e: any) { console.error('deliveries count:', e.message); }

  return ok({
    totalVehicles,
    activeVehicles,
    maintenanceCount,
    deliveriesCompleted,
    monthlyFuelSpend: 0,
    monthlyMaintenanceCost: 0,
    fuelTrend: [],
    maintenanceTrend: [],
  });
}
