'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader } from '@/components/ui/loader';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { MessageCircle, ShoppingCart, Ticket, Users, Package, Phone, Search, Eye, CheckCircle, XCircle, Play, ExternalLink } from 'lucide-react';

export default function ChatbotPage() {
  const [tab, setTab] = useState<'dashboard' | 'conversations' | 'products' | 'quotations' | 'tickets'>('dashboard');
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState<any>({});
  const [conversations, setConversations] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [quotations, setQuotations] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewItem, setViewItem] = useState<any>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [convMessages, setConvMessages] = useState<any[]>([]);

  const fetchApi = async (action: string, extra = '') => {
    const res = await fetch(`/api/chatbot?action=${action}${extra}`);
    return res.json();
  };

  const loadDashboard = async () => {
    setLoading(true);
    const [dash, convs] = await Promise.all([fetchApi('dashboard'), fetchApi('conversations')]);
    setDashboard(dash);
    setConversations(Array.isArray(convs) ? convs : convs.conversations || []);
    setLoading(false);
  };

  const loadProducts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    const data = await fetchApi('products', `&${params.toString()}`);
    setProducts(Array.isArray(data) ? data : data.products || []);
    setLoading(false);
  };

  const loadQuotations = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    const data = await fetchApi('quotations', `&${params.toString()}`);
    setQuotations(Array.isArray(data) ? data : data.quotations || []);
    setLoading(false);
  };

  const loadTickets = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    const data = await fetchApi('tickets', `&${params.toString()}`);
    setTickets(Array.isArray(data) ? data : data.tickets || []);
    setLoading(false);
  };

  useEffect(() => {
    if (tab === 'dashboard') loadDashboard();
    if (tab === 'products') loadProducts();
    if (tab === 'quotations') loadQuotations();
    if (tab === 'tickets') loadTickets();
    if (tab === 'conversations') loadDashboard();
  }, [tab]);

  useEffect(() => { if (tab === 'products') loadProducts(); }, [search]);
  useEffect(() => { if (tab === 'quotations') loadQuotations(); }, [statusFilter]);
  useEffect(() => { if (tab === 'tickets') loadTickets(); }, [statusFilter]);

  const openConversation = async (id: number) => {
    const data = await fetchApi('detail', `&path=/conversations/${id}`);
    setConvMessages(data.messages || []);
    setViewItem(data);
    setViewOpen(true);
  };

  const updateQuotationStatus = async (id: number, status: string) => {
    await fetch(`/api/chatbot?action=detail&path=/quotations/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    loadQuotations();
  };

  const updateTicketStatus = async (id: number, status: string) => {
    await fetch(`/api/chatbot?action=detail&path=/tickets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    loadTickets();
  };

  const statusColors: Record<string, 'default' | 'success' | 'warning' | 'destructive'> = {
    active: 'success', closed: 'default', new: 'warning', reviewed: 'default',
    quoted: 'success', completed: 'success', cancelled: 'destructive',
    open: 'destructive', in_progress: 'warning', resolved: 'success', high: 'destructive',
    medium: 'warning', low: 'default',
  };

  const tabs = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: MessageCircle },
    { id: 'conversations' as const, label: 'Chats', icon: Phone },
    { id: 'products' as const, label: 'Products', icon: Package },
    { id: 'quotations' as const, label: 'Orders', icon: ShoppingCart },
    { id: 'tickets' as const, label: 'Tickets', icon: Ticket },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Chatbot</h2>
          <p className="text-slate-500 mt-1">WhatsApp Business Assistant Dashboard</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => {
          const chatbotUrl = window.location.hostname === 'localhost' 
            ? 'http://localhost:4000' 
            : window.location.origin.replace('3005', '4000');
          window.open(chatbotUrl, '_blank');
        }}>
          <ExternalLink className="h-4 w-4 mr-2" />
          Open Chatbot App
        </Button>
      </div>

      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              tab === t.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <>
          {/* Dashboard */}
          {tab === 'dashboard' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Conversations', value: dashboard.stats?.totalConversations || 0, icon: MessageCircle, color: 'text-blue-600' },
                  { label: 'Active Chats', value: dashboard.stats?.activeConversations || 0, icon: Phone, color: 'text-green-600' },
                  { label: 'New Orders', value: dashboard.stats?.newQuotations || 0, icon: ShoppingCart, color: 'text-amber-600' },
                  { label: 'Open Tickets', value: dashboard.stats?.openTickets || 0, icon: Ticket, color: 'text-red-600' },
                  { label: 'Customers', value: dashboard.stats?.totalCustomers || 0, icon: Users, color: 'text-purple-600' },
                  { label: 'Products', value: dashboard.stats?.totalProducts || 0, icon: Package, color: 'text-indigo-600' },
                ].map((stat) => (
                  <Card key={stat.label}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs font-mono uppercase text-slate-500 font-bold">{stat.label}</p>
                          <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                        </div>
                        <stat.icon className={`h-8 w-8 ${stat.color} opacity-20`} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-lg">Recent Conversations</CardTitle></CardHeader>
                  <CardContent>
                    {(dashboard.recentConversations || []).map((c: any) => (
                      <div key={c.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{c.customer_name || c.phone}</p>
                          <p className="text-xs text-slate-500">{c.last_message || 'No messages'}</p>
                        </div>
                        <Badge variant={(c.status === 'active' ? 'success' : 'default') as any}>{c.status}</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-lg">Open Tickets</CardTitle></CardHeader>
                  <CardContent>
                    {(dashboard.recentTickets || []).map((t: any) => (
                      <div key={t.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{t.subject}</p>
                          <p className="text-xs text-slate-500">{t.customer_name} · {new Date(t.created_at).toLocaleDateString()}</p>
                        </div>
                        <Badge variant={statusColors[t.priority] as any}>{t.priority}</Badge>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </>
          )}

          {/* Conversations */}
          {tab === 'conversations' && (
            <Card>
              <CardContent className="p-0">
                {conversations.map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-slate-50 cursor-pointer" onClick={() => openConversation(c.id)}>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{c.customer_name || c.phone}</p>
                      <p className="text-xs text-slate-500 truncate max-w-md">{c.last_message || 'No messages'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={(c.status === 'active' ? 'success' : 'default') as any}>{c.status}</Badge>
                      <span className="text-xs text-slate-400">{c.message_count || 0} msgs</span>
                      <Eye className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Products */}
          {tab === 'products' && (
            <>
              <div className="relative w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." className="pl-9" />
              </div>
              <Card>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200">
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Name</th>
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Category</th>
                        <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Price</th>
                        <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p: any) => (
                        <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4 font-medium">{p.name}</td>
                          <td className="py-3 px-4"><span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{p.category}</span></td>
                          <td className="py-3 px-4 text-right font-mono">ZMW {p.price?.toLocaleString()}</td>
                          <td className="py-3 px-4 text-right">
                            <span className={`font-mono font-semibold ${p.stock < 5 ? 'text-red-600' : p.stock < 15 ? 'text-amber-600' : 'text-green-600'}`}>{p.stock}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}

          {/* Quotations / Orders */}
          {tab === 'quotations' && (
            <>
              <div className="w-44">
                <Select
                  options={[{ value: '', label: 'All Status' }, { value: 'new', label: 'New' }, { value: 'reviewed', label: 'Reviewed' }, { value: 'quoted', label: 'Quoted' }, { value: 'completed', label: 'Completed' }]}
                  value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {quotations.map((q: any) => (
                  <Card key={q.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-sm">{q.product_name}</p>
                          <p className="text-xs text-slate-500">{q.customer_name || 'Unknown'} · Qty: {q.quantity}</p>
                        </div>
                        <Badge variant={statusColors[q.status] as any}>{q.status}</Badge>
                      </div>
                      <p className="text-xs text-slate-400">{new Date(q.created_at).toLocaleDateString()}</p>
                      {q.status !== 'completed' && q.status !== 'cancelled' && (
                        <div className="flex gap-2 mt-3">
                          {q.status === 'new' && <Button size="sm" onClick={() => updateQuotationStatus(q.id, 'reviewed')}><Play className="h-3 w-3 mr-1" /> Review</Button>}
                          <Button size="sm" variant="secondary" onClick={() => updateQuotationStatus(q.id, 'completed')}><CheckCircle className="h-3 w-3 mr-1" /> Complete</Button>
                          <Button size="sm" variant="secondary" onClick={() => updateQuotationStatus(q.id, 'cancelled')}><XCircle className="h-3 w-3 mr-1" /></Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}

          {/* Tickets */}
          {tab === 'tickets' && (
            <>
              <div className="w-44">
                <Select
                  options={[{ value: '', label: 'All Status' }, { value: 'open', label: 'Open' }, { value: 'in_progress', label: 'In Progress' }, { value: 'resolved', label: 'Resolved' }]}
                  value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tickets.map((t: any) => (
                  <Card key={t.id} className={t.priority === 'high' ? 'border-red-200 bg-red-50/30' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{t.subject}</p>
                          <p className="text-xs text-slate-500 mt-1">{t.description?.substring(0, 100)}</p>
                        </div>
                        <div className="flex gap-1">
                          <Badge variant={statusColors[t.status] as any}>{t.status}</Badge>
                          <Badge variant={statusColors[t.priority] as any}>{t.priority}</Badge>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <p className="text-xs text-slate-400">{t.customer_name} · {t.customer_phone}</p>
                        <div className="flex gap-1">
                          {t.status === 'open' && <Button size="sm" onClick={() => updateTicketStatus(t.id, 'in_progress')}><Play className="h-3 w-3 mr-1" /> Start</Button>}
                          {t.status === 'in_progress' && <Button size="sm" variant="secondary" onClick={() => updateTicketStatus(t.id, 'resolved')}><CheckCircle className="h-3 w-3 mr-1" /> Resolve</Button>}
                          <Button size="sm" variant="ghost" onClick={() => window.open(`https://wa.me/${t.customer_phone}`, '_blank')}>
                            <Phone className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Conversation Detail Dialog */}
      <Dialog open={viewOpen} onClose={() => { setViewOpen(false); setViewItem(null); }} title={`Chat with ${viewItem?.customer_name || viewItem?.phone || 'Customer'}`} size="lg">
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {convMessages.map((m: any, idx: number) => (
            <div key={idx} className={`flex ${m.direction === 'outgoing' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm ${m.direction === 'outgoing' ? 'bg-mine-blue-800 text-white rounded-br-md' : 'bg-slate-100 text-slate-800 rounded-bl-md'}`}>
                {m.content}
                <p className={`text-[10px] mt-1 ${m.direction === 'outgoing' ? 'text-white/60' : 'text-slate-400'}`}>
                  {new Date(m.created_at).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setViewOpen(false); setViewItem(null); }}>Close</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
