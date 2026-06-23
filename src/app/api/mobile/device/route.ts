import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, created, badRequest, getBody } from '@/lib/api';

// GET: Dashboard stats + device list
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = request.nextUrl;
  const deviceId = searchParams.get('deviceId');

  if (deviceId) {
    const device = await prisma.erpMobileDevice.findUnique({
      where: { deviceId },
      include: {
        users: true,
        sales: { orderBy: { soldAt: 'desc' }, take: 50 },
        syncLogs: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    return ok(device);
  }

  const [devices, totalDevices, onlineDevices, totalSales, totalOrdersToday] = await Promise.all([
    prisma.erpMobileDevice.findMany({ include: { _count: { select: { users: true, sales: true } } }, orderBy: { lastSeenAt: 'desc' } }),
    prisma.erpMobileDevice.count(),
    prisma.erpMobileDevice.count({ where: { isOnline: true } }),
    prisma.erpMobileSale.findMany({ select: { grandTotal: true } }),
    prisma.erpMobileSale.count({ where: { soldAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } }),
  ]);

  const totalSalesAmount = totalSales.reduce((s, t) => s + Number(t.grandTotal), 0);

  return ok({
    devices,
    kpis: {
      totalDevices,
      onlineDevices,
      offlineDevices: totalDevices - onlineDevices,
      totalSales: totalSalesAmount,
      totalSalesCount: totalSales.length,
      ordersToday: totalOrdersToday,
    },
  });
}

// POST: Register/heartbeat from a device
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { deviceId, deviceName, platform, appVersion } = body as any;
  if (!deviceId) return badRequest('deviceId required');

  const device = await prisma.erpMobileDevice.upsert({
    where: { deviceId },
    update: {
      deviceName: deviceName || 'Unknown Device',
      platform: platform || 'android',
      appVersion: appVersion || null,
      lastSeenAt: new Date(),
      isOnline: true,
    },
    create: {
      deviceId,
      deviceName: deviceName || 'Unknown Device',
      platform: platform || 'android',
      appVersion: appVersion || null,
      lastSeenAt: new Date(),
      isOnline: true,
      companyId: '',
    },
  });

  return ok(device);
}
