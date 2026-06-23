import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, ok, badRequest, getBody } from '@/lib/api';

// POST: Sync sales from mobile device to ERP
export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const { deviceId, orders, users } = body as any;

  if (!deviceId) return badRequest('deviceId required');

  const results = { orders: 0, users: 0 };

  // Sync users
  if (users && Array.isArray(users)) {
    for (const u of users) {
      if (u.id && u.displayName) {
        await prisma.erpMobileUser.upsert({
          where: { id: u.id },
          update: { displayName: u.displayName, role: u.role || 'sales_rep', lastLoginAt: new Date(), deviceId },
          create: { id: u.id, deviceId, username: u.id, displayName: u.displayName, role: u.role || 'sales_rep', companyId: '', lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt) : new Date() },
        });
        results.users++;
      }
    }
  }

  // Sync orders
  if (orders && Array.isArray(orders)) {
    for (const o of orders) {
      const itemsCount = (o.items || []).reduce((s: number, i: any) => s + (i.qty || i.quantity || 0), 0);
      await prisma.erpMobileSale.upsert({
        where: { id: o.id || `ms_${Date.now()}_${Math.random().toString(36).slice(2)}` },
        update: {
          status: o.status || 'confirmed',
          syncedAt: new Date(),
        },
        create: {
          id: o.id || `ms_${Date.now()}_${Math.random().toString(36).slice(2)}`,
          deviceId,
          userId: o.userId || o.salesRepId || null,
          orderNumber: o.orderNumber || `SO-${Date.now()}`,
          customerName: o.customerName || 'Unknown',
          customerId: o.customerId || null,
          salesRepName: o.salesRepName || null,
          subtotal: Number(o.subtotal) || 0,
          tax: Number(o.tax) || 0,
          grandTotal: Number(o.grandTotal) || 0,
          itemsCount,
          items: o.items || [],
          status: o.status || 'confirmed',
          soldAt: o.createdAt ? new Date(o.createdAt) : new Date(),
          companyId: '',
        },
      });
      results.orders++;
    }
  }

  // Update device sync status
  await prisma.erpMobileDevice.update({
    where: { deviceId },
    data: {
      lastSyncAt: new Date(),
      syncStatus: 'synced',
      isOnline: true,
      totalOrders: { increment: results.orders },
      totalSales: { increment: orders ? orders.reduce((s: number, o: any) => s + (Number(o.grandTotal) || 0), 0) : 0 },
    },
  });

  // Log sync
  await prisma.erpMobileSyncLog.create({
    data: {
      deviceId,
      action: 'sync',
      status: 'success',
      details: `Synced ${results.orders} orders, ${results.users} users`,
      recordsCount: results.orders + results.users,
      companyId: '',
    },
  });

  return ok({ success: true, ...results });
}
