import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, ok, getBody } from '@/lib/api';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getSession();
  if (!session) return unauthorized();

  const item = await prisma.fleetDelivery.findUnique({
    where: { id: params.id },
  });
  if (!item) return notFound('Delivery not found');
  return ok(item);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.fleetDelivery.findUnique({
    where: { id: params.id },
  });
  if (!existing) return notFound('Delivery not found');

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
    actualDate,
    status,
    notes,
  } = body;

  const data: Record<string, unknown> = {};
  if (salesOrderId !== undefined) data.salesOrderId = salesOrderId;
  if (vehicleId !== undefined) data.vehicleId = vehicleId;
  if (vehiclePlate !== undefined) data.vehiclePlate = vehiclePlate;
  if (driverId !== undefined) data.driverId = driverId;
  if (driverName !== undefined) data.driverName = driverName;
  if (customerId !== undefined) data.customerId = customerId;
  if (customerName !== undefined) data.customerName = customerName;
  if (destination !== undefined) data.destination = destination;
  if (scheduledDate !== undefined) data.scheduledDate = scheduledDate;
  if (actualDate !== undefined) data.actualDate = actualDate;
  if (status !== undefined) data.status = status;
  if (notes !== undefined) data.notes = notes;

  const item = await prisma.fleetDelivery.update({
    where: { id: params.id },
    data: data as any,
  });
  return ok(item);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const session = await getSession();
  if (!session) return unauthorized();

  const existing = await prisma.fleetDelivery.findUnique({
    where: { id: params.id },
  });
  if (!existing) return notFound('Delivery not found');

  await prisma.fleetDelivery.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
