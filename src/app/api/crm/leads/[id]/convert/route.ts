import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, unauthorized, notFound, badRequest, ok, getNextSequence } from '@/lib/api';

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return unauthorized();

  const lead = await prisma.erpLead.findUnique({ where: { id: params.id } });
  if (!lead) return notFound('Lead not found');
  if (lead.status === 'Converted') return badRequest('Lead is already converted');

  const customerCode = await getNextSequence(prisma, 'erpCustomer', 'code', 'CUS');

  const customer = await prisma.erpCustomer.create({
    data: {
      code: customerCode,
      name: lead.companyName,
      type: 'company',
      contactPerson: lead.contactPerson,
      email: lead.email,
      phone: lead.phone,
      city: lead.city,
      notes: lead.notes,
      assignedToUserId: lead.assignedToUserId,
    },
  });

  const updatedLead = await prisma.erpLead.update({
    where: { id: params.id },
    data: {
      status: 'Converted',
      convertedToCustomerId: customer.id,
      convertedAt: new Date(),
    },
  });

  return ok({ customer, lead: updatedLead });
}
