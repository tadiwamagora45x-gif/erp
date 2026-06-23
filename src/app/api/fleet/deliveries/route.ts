import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  getSession,
  unauthorized,
  badRequest,
  ok,
  created,
  getBody,
  getNextSequence,
} from '@/lib/api';

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const status = searchParams.get('status');

  const where: any = {};
  if (search) {
    where.OR = [
      { deliveryNumber: { contains: search } },
      { customerName: { contains: search } },
      { destination: { contains: search } },
      { vehiclePlate: { contains: search } },
      { driverName: { contains: search } },
    ];
  }
  if (status) where.status = status;

  const items = await prisma.fleetDelivery.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  });

  return ok({ items });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const body = await getBody(request);
  const {
    salesOrderId,
    vehicleId,
    vehiclePlate,
    driverId,
    driverName,
    customerId,
    customerName,
    destination,
    scheduledDate,
    notes,
  } = body;

  if (!destination) return badRequest('Destination is required');

  const deliveryNumber = await getNextSequence(
    prisma,
    'fleetDelivery',
    'deliveryNumber',
    'DEL',
  );

  const item = await prisma.fleetDelivery.create({
    data: {
      deliveryNumber,
      salesOrderId: salesOrderId as string,
      vehicleId: vehicleId as string,
      vehiclePlate: vehiclePlate as string,
      driverId: driverId as string,
      driverName: driverName as string,
      customerId: customerId as string,
      customerName: customerName as string,
      destination: destination as string,
      scheduledDate: scheduledDate as string,
      notes: notes as string,
    },
  });

  return created(item);
}
