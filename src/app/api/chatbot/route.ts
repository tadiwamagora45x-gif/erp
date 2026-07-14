import { NextRequest, NextResponse } from 'next/server';
import { getSession, unauthorized, ok } from '@/lib/api';
import { prisma } from '@/lib/prisma';

const CHATBOT_API = process.env.CHATBOT_BACKEND_URL || 'http://localhost:4000/api';
const CHATBOT_CREDENTIALS = { email: 'admin@mineazy.com', password: 'admin123' };

let cachedToken: string | null = null;
let tokenExpiry = 0;

async function getChatbotToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const res = await fetch(`${CHATBOT_API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(CHATBOT_CREDENTIALS),
  });
  const data = await res.json();
  cachedToken = data.token;
  tokenExpiry = Date.now() + 23 * 60 * 60 * 1000;
  return cachedToken!;
}

async function proxyToChatbot(path: string) {
  const token = await getChatbotToken();
  const res = await fetch(`${CHATBOT_API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return ok(data);
}

function getCompanyId(): string {
  return process.env.DEFAULT_COMPANY_ID || '';
}

// ============ POST: Receive data from chatbot ============

async function syncCustomer(data: any) {
  const companyId = getCompanyId();
  const existing = await prisma.erpCustomer.findFirst({
    where: { phone: data.phone, companyId },
  });
  if (existing) {
    await prisma.erpCustomer.update({
      where: { id: existing.id },
      data: {
        name: data.name || existing.name,
        mobile: data.phone,
        updatedAt: new Date(),
      },
    });
    return existing;
  }
  const count = await prisma.erpCustomer.count({ where: { companyId } });
  const code = `CUST-${String(count + 1).padStart(4, '0')}`;
  return prisma.erpCustomer.create({
    data: {
      companyId,
      code,
      name: data.name || data.phone || 'WhatsApp Customer',
      mobile: data.phone,
      phone: data.phone,
      notes: 'Created via WhatsApp Chatbot',
    },
  });
}

async function syncQuotation(data: any) {
  const companyId = getCompanyId();
  const customerName = data.customer_name || 'WhatsApp Customer';
  const customerPhone = data.customer_phone || '';
  const productName = data.product_name || 'Unknown Product';
  const quantity = parseFloat(data.quantity) || 1;
  const notes = data.notes || '';
  const priceMatch = notes.match(/Price per unit:\s*\$?([\d.]+)/);
  const totalMatch = notes.match(/Total:\s*\$?([\d.]+)/);
  const unitPrice = priceMatch ? parseFloat(priceMatch[1]) : 0;
  const total = totalMatch ? parseFloat(totalMatch[1]) : unitPrice * quantity;

  const last = await prisma.erpQuotation.findFirst({
    where: { companyId },
    orderBy: { createdAt: 'desc' },
    select: { quotationNumber: true },
  });
  let num = 1;
  if (last?.quotationNumber) {
    const m = last.quotationNumber.match(/(\d+)$/);
    if (m) num = parseInt(m[1]) + 1;
  }
  const quotationNumber = `QT-${String(num).padStart(4, '0')}`;

  return prisma.erpQuotation.create({
    data: {
      companyId,
      quotationNumber,
      customerName,
      quotationDate: new Date().toISOString().split('T')[0],
      status: data.status === 'new' ? 'Draft' : (data.status || 'Draft'),
      subtotal: total,
      total,
      notes: `WhatsApp Chatbot Quotation\n${notes}\nCustomer Phone: ${customerPhone}`,
      createdBy: 'chatbot',
      lines: {
        create: {
          productId: 'chatbot-product',
          productName,
          quantity,
          unitPrice,
          total,
        },
      },
    },
  });
}

async function syncTicket(data: any) {
  const companyId = getCompanyId();
  return prisma.erpTask.create({
    data: {
      companyId,
      title: data.subject || 'WhatsApp Support Request',
      description: data.description || '',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: 'Pending',
      createdByUserId: 'chatbot',
    },
  });
}

async function syncMessage(data: any) {
  const companyId = getCompanyId();
  const direction = data.direction === 'incoming' ? 'Incoming WhatsApp' : 'Outgoing WhatsApp';
  return prisma.erpActivity.create({
    data: {
      companyId,
      type: direction,
      note: `${data.direction === 'incoming' ? '📥' : '📤'} ${data.customer_name || ''}: ${data.content || ''}`,
      createdByUserId: 'chatbot',
    },
  });
}

export async function POST(request: NextRequest) {
  const apiKey = request.headers.get('x-api-key');
  const expectedKey = process.env.CHATBOT_API_KEY || 'mineazy-chatbot-sync-key-2026';
  if (apiKey !== expectedKey) {
    return NextResponse.json({ error: 'Unauthorized', debug: expectedKey ? 'key set' : 'key missing' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, data } = body;

    switch (type) {
      case 'customer':
        await syncCustomer(data);
        break;
      case 'quotation':
        await syncQuotation(data);
        break;
      case 'ticket':
        await syncTicket(data);
        break;
      case 'message':
        await syncMessage(data);
        break;
      default:
        return NextResponse.json({ error: `Unknown type: ${type}` }, { status: 400 });
    }

    return NextResponse.json({ success: true, type });
  } catch (err: any) {
    console.error('Chatbot sync error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function checkApiKey(request: NextRequest): boolean {
  const apiKey = request.headers.get('x-api-key');
  const expectedKey = process.env.CHATBOT_API_KEY || 'mineazy-chatbot-sync-key-2026';
  return apiKey === expectedKey;
}

// ============ GET: Proxy chatbot data to ERP dashboard OR API-key access ============

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const action = searchParams.get('action') || 'dashboard';

  // API-key authenticated: return ERP products directly
  if (checkApiKey(request)) {
    if (action === 'erp-products') {
      const items = await prisma.erpProduct.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      });
      return ok(items);
    }
  }

  const session = await getSession();
  if (!session) return unauthorized();

  const path = searchParams.get('path') || '';

  switch (action) {
    case 'dashboard': return proxyToChatbot('/dashboard');
    case 'products': return proxyToChatbot(`/products?${searchParams.toString()}`);
    case 'quotations': return proxyToChatbot(`/quotations?${searchParams.toString()}`);
    case 'tickets': return proxyToChatbot(`/tickets?${searchParams.toString()}`);
    case 'conversations': return proxyToChatbot(`/conversations?${searchParams.toString()}`);
    case 'customers': return proxyToChatbot(`/customers?${searchParams.toString()}`);
    case 'settings': return proxyToChatbot('/settings');
    case 'notifications': return proxyToChatbot('/notifications');
    case 'detail': return proxyToChatbot(path);
    default: return ok({ error: 'Invalid action' });
  }
}
