import { NextRequest } from 'next/server';
import { getSession, unauthorized, ok } from '@/lib/api';

const CHATBOT_API = 'http://localhost:3000/api';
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
  tokenExpiry = Date.now() + 23 * 60 * 60 * 1000; // 23 hours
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

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { searchParams } = request.nextUrl;
  const action = searchParams.get('action') || 'dashboard';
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
