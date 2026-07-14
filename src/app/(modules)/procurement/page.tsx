'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
import { Loader } from '@/components/ui/loader';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ClipboardList, FileText, MessageSquareText, Plus, Search, Edit2, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

interface ReqLine {
  productName: string;
  quantity: number;
  unit: string;
  estimatedUnitPrice: number;
  total: number;
}

interface Requisition {
  id: string;
  prNumber: string;
  requestorName: string;
  department: string;
  requiredDate: string;
  status: string;
  totalAmount: number;
  notes: string;
  createdAt: string;
  lines: ReqLine[];
}

interface RfqLine {
  productName: string;
  quantity: number;
  unit: string;
}

interface QuoteLine {
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface SupplierQuote {
  id: string;
  rfqId: string;
  supplierName: string;
  quoteNumber: string;
  subtotal: number;
  taxAmount: number;
  total: number;
  deliveryDays: number;
  paymentTerms: string;
  status: string;
  lines: QuoteLine[];
}

interface Rfq {
  id: string;
  rfqNumber: string;
  title: string;
  status: string;
  createdBy: string;
  deadlineDate: string;
  createdAt: string;
  notes: string;
  lines: RfqLine[];
  quotes?: { id: string }[];
}

const reqStatusColors: Record<string, 'default' | 'warning' | 'success' | 'destructive' | 'secondary'> = {
  Draft: 'default',
  Submitted: 'warning',
  Approved: 'success',
  Rejected: 'destructive',
  Ordered: 'secondary',
};

const rmaStatusColors: Record<string, 'default' | 'warning' | 'success' | 'destructive' | 'secondary'> = {
  Pending: 'default',
  Inspected: 'warning',
  Approved: 'success',
  Rejected: 'destructive',
  Refunded: 'secondary',
};

const emptyReqForm = { requestorName: '', department: '', requiredDate: '', notes: '' };
const emptyRfqForm = { title: '', deadlineDate: '', notes: '' };
const emptyQuoteForm = { supplierName: '', rfqId: '', quoteNumber: '', taxAmount: '0', deliveryDays: '0', paymentTerms: '', notes: '' };

function RequisitionsTab() {
  const [data, setData] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyReqForm);
  const [lines, setLines] = useState<{ productName: string; quantity: string; unit: string; estimatedUnitPrice: string }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/procurement/requisitions?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) { console.error('Failed to fetch requisitions', e); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const searchProducts = async (q: string) => {
    setProductSearch(q);
    if (q.length < 2) { setProductResults([]); return; }
    try {
      const res = await fetch(`/api/inventory/products?search=${encodeURIComponent(q)}&limit=10`);
      const json = await res.json();
      setProductResults(json.items || []);
    } catch { setProductResults([]); }
  };

  const addLine = (product?: any) => {
    setLines([...lines, {
      productName: product?.name || '',
      quantity: '1',
      unit: product?.unit || 'each',
      estimatedUnitPrice: product?.costPrice?.toString() || '0',
    }]);
    setProductSearch('');
    setProductResults([]);
  };

  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/procurement/requisitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, requestedBy: 'user', lines }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Create failed' })); alert(err.error); return; }
      setDialogOpen(false);
      setForm(emptyReqForm);
      setLines([]);
      fetchData();
    } catch { alert('Network error.'); }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/procurement/requisitions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) { alert('Failed to update status'); return; }
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this requisition?')) return;
    await fetch(`/api/procurement/requisitions/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const totalValue = data.reduce((s, r) => s + Number(r.totalAmount || 0), 0);
  const pending = data.filter(r => r.status === 'Draft' || r.status === 'Submitted').length;
  const approved = data.filter(r => r.status === 'Approved').length;

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Purchase Requisitions</h2>
          <p className="text-slate-500 mt-1">Manage internal purchase requests</p>
        </div>
        <Button onClick={() => { setForm(emptyReqForm); setLines([]); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />New Requisition
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Total</p><p className="text-xl font-bold text-slate-900">{data.length}</p></div>
          <div className="p-2 bg-blue-50 rounded-lg"><ClipboardList className="h-5 w-5 text-mine-blue-800" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Pending</p><p className="text-xl font-bold text-amber-600">{pending}</p></div>
          <div className="p-2 bg-amber-50 rounded-lg"><ClipboardList className="h-5 w-5 text-amber-600" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Approved</p><p className="text-xl font-bold text-green-600">{approved}</p></div>
          <div className="p-2 bg-green-50 rounded-lg"><ClipboardList className="h-5 w-5 text-green-600" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Total Value</p><p className="text-xl font-bold text-mine-blue-800">{formatCurrency(totalValue)}</p></div>
          <div className="p-2 bg-indigo-50 rounded-lg"><ClipboardList className="h-5 w-5 text-indigo-600" /></div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><ClipboardList className="h-5 w-5 text-mine-blue-800" />Requisitions</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" placeholder="Search PR# or requestor..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
              </div>
              <Select options={[{ value: '', label: 'All Status' }, { value: 'Draft', label: 'Draft' }, { value: 'Submitted', label: 'Submitted' }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'Ordered', label: 'Ordered' }]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PR #</TableHead>
                <TableHead>Requestor</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Required Date</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((req) => (
                <TableRow key={req.id}>
                  <TableCell className="font-mono text-sm font-medium">{req.prNumber}</TableCell>
                  <TableCell>{req.requestorName}</TableCell>
                  <TableCell className="text-xs text-slate-600">{req.department || '-'}</TableCell>
                  <TableCell>{req.requiredDate ? formatDate(req.requiredDate) : '-'}</TableCell>
                  <TableCell className="text-right font-mono font-semibold">{formatCurrency(Number(req.totalAmount))}</TableCell>
                  <TableCell><Badge variant={reqStatusColors[req.status] || 'default'}>{req.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {req.status === 'Draft' && <button onClick={() => updateStatus(req.id, 'Submitted')} className="px-2 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-600 rounded">Submit</button>}
                      {req.status === 'Submitted' && <button onClick={() => updateStatus(req.id, 'Approved')} className="px-2 py-1 text-xs bg-green-50 hover:bg-green-100 text-green-600 rounded">Approve</button>}
                      {(req.status === 'Submitted' || req.status === 'Draft') && <button onClick={() => updateStatus(req.id, 'Rejected')} className="px-2 py-1 text-xs bg-red-50 hover:bg-red-100 text-red-600 rounded">Reject</button>}
                      {req.status === 'Approved' && <button onClick={() => updateStatus(req.id, 'Ordered')} className="px-2 py-1 text-xs bg-purple-50 hover:bg-purple-100 text-purple-600 rounded">Order</button>}
                      <button onClick={() => handleDelete(req.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-500 py-8">No requisitions found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Purchase Requisition" size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Requestor Name *" value={form.requestorName} onChange={(e) => setForm({ ...form, requestorName: e.target.value })} placeholder="e.g. John Doe" />
            <Input label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="e.g. Operations" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Required Date" type="date" value={form.requiredDate} onChange={(e) => setForm({ ...form, requiredDate: e.target.value })} />
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />

          <div className="border rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 mb-3">Line Items</h4>
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <span className="text-sm font-medium flex-1">{line.productName}</span>
                <Input type="number" value={line.quantity} onChange={(e) => { const n = [...lines]; n[idx].quantity = e.target.value; setLines(n); }} className="w-20" placeholder="Qty" />
                <Input value={line.unit} onChange={(e) => { const n = [...lines]; n[idx].unit = e.target.value; setLines(n); }} className="w-20" placeholder="Unit" />
                <Input type="number" value={line.estimatedUnitPrice} onChange={(e) => { const n = [...lines]; n[idx].estimatedUnitPrice = e.target.value; setLines(n); }} className="w-28" placeholder="Est. Price" />
                <button onClick={() => removeLine(idx)} className="p-1 text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="relative mt-2">
              <Input value={productSearch} onChange={(e) => searchProducts(e.target.value)} placeholder="Search product to add..." />
              {productResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg mt-1 shadow-lg max-h-40 overflow-auto">
                  {productResults.map((p: any) => (
                    <button key={p.id} onClick={() => addLine(p)} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b last:border-0">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-slate-400 ml-2">({p.unit || 'each'})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create Requisition</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

function RfqsTab() {
  const [data, setData] = useState<Rfq[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyRfqForm);
  const [lines, setLines] = useState<{ productName: string; quantity: string; unit: string }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [quotesCache, setQuotesCache] = useState<Record<string, SupplierQuote[]>>({});

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/procurement/rfqs?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) { console.error('Failed to fetch RFQs', e); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const searchProducts = async (q: string) => {
    setProductSearch(q);
    if (q.length < 2) { setProductResults([]); return; }
    try {
      const res = await fetch(`/api/inventory/products?search=${encodeURIComponent(q)}&limit=10`);
      const json = await res.json();
      setProductResults(json.items || []);
    } catch { setProductResults([]); }
  };

  const addLine = (product?: any) => {
    setLines([...lines, { productName: product?.name || '', quantity: '1', unit: product?.unit || 'each' }]);
    setProductSearch('');
    setProductResults([]);
  };

  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/procurement/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, createdBy: 'user', lines }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Create failed' })); alert(err.error); return; }
      setDialogOpen(false);
      setForm(emptyRfqForm);
      setLines([]);
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this RFQ?')) return;
    await fetch(`/api/procurement/rfqs/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const toggleExpand = async (rfqId: string) => {
    if (expandedId === rfqId) { setExpandedId(null); return; }
    setExpandedId(rfqId);
    if (!quotesCache[rfqId]) {
      try {
        const res = await fetch(`/api/procurement/rfqs/${rfqId}`);
        const rfq = await res.json();
        setQuotesCache(prev => ({ ...prev, [rfqId]: rfq.quotes || [] }));
      } catch { }
    }
  };

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Request for Quotations</h2>
          <p className="text-slate-500 mt-1">Manage RFQs and supplier responses</p>
        </div>
        <Button onClick={() => { setForm(emptyRfqForm); setLines([]); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />New RFQ
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><FileText className="h-5 w-5 text-mine-blue-800" />RFQs</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" placeholder="Search RFQs..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
              </div>
              <Select options={[{ value: '', label: 'All Status' }, { value: 'Draft', label: 'Draft' }, { value: 'Sent', label: 'Sent' }, { value: 'Closed', label: 'Closed' }]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>RFQ #</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Deadline</TableHead>
                <TableHead>Quotes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((rfq) => (
                <>
                  <TableRow key={rfq.id} className="cursor-pointer hover:bg-slate-50" onClick={() => toggleExpand(rfq.id)}>
                    <TableCell>{expandedId === rfq.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</TableCell>
                    <TableCell className="font-mono text-sm font-medium">{rfq.rfqNumber}</TableCell>
                    <TableCell className="font-medium">{rfq.title}</TableCell>
                    <TableCell><Badge variant={rfq.status === 'Draft' ? 'default' : rfq.status === 'Sent' ? 'warning' : 'secondary'}>{rfq.status}</Badge></TableCell>
                    <TableCell className="text-xs">{formatDate(rfq.createdAt)}</TableCell>
                    <TableCell className="text-xs">{rfq.deadlineDate ? formatDate(rfq.deadlineDate) : '-'}</TableCell>
                    <TableCell><Badge variant="secondary">{rfq.quotes?.length || 0}</Badge></TableCell>
                    <TableCell className="text-right">
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(rfq.id); }} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </TableCell>
                  </TableRow>
                  {expandedId === rfq.id && (
                    <TableRow key={`${rfq.id}-expand`}>
                      <TableCell colSpan={8} className="bg-slate-50 p-4">
                        <div className="space-y-3">
                          <h5 className="text-sm font-semibold text-slate-700">RFQ Lines</h5>
                          <table className="w-full text-sm border">
                            <thead><tr className="bg-slate-100"><th className="text-left p-2">Product</th><th className="text-right p-2">Qty</th><th className="text-right p-2">Unit</th></tr></thead>
                            <tbody>
                              {rfq.lines?.map((l, i) => (
                                <tr key={i} className="border-t"><td className="p-2">{l.productName}</td><td className="text-right p-2 font-mono">{Number(l.quantity)}</td><td className="text-right p-2">{l.unit}</td></tr>
                              ))}
                            </tbody>
                          </table>
                          <h5 className="text-sm font-semibold text-slate-700 mt-4">Supplier Quotes Comparison</h5>
                          {quotesCache[rfq.id]?.length ? (
                            <table className="w-full text-sm border">
                              <thead><tr className="bg-slate-100"><th className="text-left p-2">Supplier</th><th className="text-left p-2">Quote #</th><th className="text-right p-2">Subtotal</th><th className="text-right p-2">Tax</th><th className="text-right p-2">Total</th><th className="text-right p-2">Delivery (days)</th><th className="text-left p-2">Terms</th><th className="text-left p-2">Status</th></tr></thead>
                              <tbody>
                                {quotesCache[rfq.id].map((q) => (
                                  <tr key={q.id} className="border-t">
                                    <td className="p-2 font-medium">{q.supplierName}</td>
                                    <td className="p-2 font-mono text-xs">{q.quoteNumber || '-'}</td>
                                    <td className="text-right p-2 font-mono">{formatCurrency(Number(q.subtotal))}</td>
                                    <td className="text-right p-2 font-mono">{formatCurrency(Number(q.taxAmount))}</td>
                                    <td className="text-right p-2 font-mono font-semibold">{formatCurrency(Number(q.total))}</td>
                                    <td className="text-right p-2">{q.deliveryDays}</td>
                                    <td className="p-2 text-xs">{q.paymentTerms || '-'}</td>
                                    <td className="p-2"><Badge variant="secondary">{q.status}</Badge></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          ) : <p className="text-sm text-slate-400">No quotes received yet</p>}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-slate-500 py-8">No RFQs found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New RFQ" size="xl">
        <div className="space-y-4">
          <Input label="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Equipment Parts Q3" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Deadline Date" type="date" value={form.deadlineDate} onChange={(e) => setForm({ ...form, deadlineDate: e.target.value })} />
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional notes" />

          <div className="border rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 mb-3">Line Items</h4>
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <span className="text-sm font-medium flex-1">{line.productName}</span>
                <Input type="number" value={line.quantity} onChange={(e) => { const n = [...lines]; n[idx].quantity = e.target.value; setLines(n); }} className="w-20" placeholder="Qty" />
                <Input value={line.unit} onChange={(e) => { const n = [...lines]; n[idx].unit = e.target.value; setLines(n); }} className="w-20" placeholder="Unit" />
                <button onClick={() => removeLine(idx)} className="p-1 text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="relative mt-2">
              <Input value={productSearch} onChange={(e) => searchProducts(e.target.value)} placeholder="Search product to add..." />
              {productResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg mt-1 shadow-lg max-h-40 overflow-auto">
                  {productResults.map((p: any) => (
                    <button key={p.id} onClick={() => addLine(p)} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b last:border-0">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-slate-400 ml-2">({p.unit || 'each'})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create RFQ</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

function SupplierQuotesTab() {
  const [data, setData] = useState<SupplierQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rfqs, setRfqs] = useState<Rfq[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyQuoteForm);
  const [lines, setLines] = useState<{ productName: string; quantity: string; unitPrice: string }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<any[]>([]);
  const [compareRfqId, setCompareRfqId] = useState<string>('');
  const [compareQuotes, setCompareQuotes] = useState<SupplierQuote[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/procurement/quotes?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) { console.error('Failed to fetch quotes', e); }
    finally { setLoading(false); }
  }, [search]);

  const fetchRfqs = async () => {
    try {
      const res = await fetch('/api/procurement/rfqs?limit=500');
      const json = await res.json();
      setRfqs(json.items || []);
    } catch { }
  };

  useEffect(() => { fetchData(); }, [fetchData]);

  const searchProducts = async (q: string) => {
    setProductSearch(q);
    if (q.length < 2) { setProductResults([]); return; }
    try {
      const res = await fetch(`/api/inventory/products?search=${encodeURIComponent(q)}&limit=10`);
      const json = await res.json();
      setProductResults(json.items || []);
    } catch { setProductResults([]); }
  };

  const addLine = (product?: any) => {
    setLines([...lines, { productName: product?.name || '', quantity: '1', unitPrice: product?.costPrice?.toString() || '0' }]);
    setProductSearch('');
    setProductResults([]);
  };

  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));

  const openCreate = async () => {
    setForm(emptyQuoteForm);
    setLines([]);
    await fetchRfqs();
    setDialogOpen(true);
  };

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/procurement/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Create failed' })); alert(err.error); return; }
      setDialogOpen(false);
      setForm(emptyQuoteForm);
      setLines([]);
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this quote?')) return;
    await fetch(`/api/procurement/quotes/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const openCompare = async (rfqId: string) => {
    setCompareRfqId(rfqId);
    try {
      const res = await fetch(`/api/procurement/rfqs/${rfqId}`);
      const rfq = await res.json();
      setCompareQuotes(rfq.quotes || []);
      setCompareOpen(true);
    } catch { }
  };

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Supplier Quotes</h2>
          <p className="text-slate-500 mt-1">Manage and compare supplier quotations</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />New Quote
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><MessageSquareText className="h-5 w-5 text-mine-blue-800" />Quotes</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="text" placeholder="Search quotes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>RFQ #</TableHead>
                <TableHead>Quote #</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Delivery Days</TableHead>
                <TableHead>Payment Terms</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((quote) => {
                const rfq = rfqs.find(r => r.id === quote.rfqId);
                return (
                  <TableRow key={quote.id}>
                    <TableCell className="font-medium">{quote.supplierName}</TableCell>
                    <TableCell className="font-mono text-xs">{rfq?.rfqNumber || '-'}</TableCell>
                    <TableCell className="font-mono text-xs">{quote.quoteNumber || '-'}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">{formatCurrency(Number(quote.total))}</TableCell>
                    <TableCell className="text-right">{quote.deliveryDays}</TableCell>
                    <TableCell className="text-xs">{quote.paymentTerms || '-'}</TableCell>
                    <TableCell><Badge variant="secondary">{quote.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => quote.rfqId && openCompare(quote.rfqId)} className="px-2 py-1 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded">Compare</button>
                        <button onClick={() => handleDelete(quote.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {data.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-slate-500 py-8">No quotes found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Supplier Quote" size="xl">
        <div className="space-y-4">
          <Select label="RFQ *" options={[{ value: '', label: 'Select RFQ...' }, ...rfqs.map(r => ({ value: r.id, label: `${r.rfqNumber} - ${r.title}` }))]} value={form.rfqId} onChange={(e) => setForm({ ...form, rfqId: e.target.value })} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Supplier Name *" value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} placeholder="e.g. Equip Co" />
            <Input label="Quote Number" value={form.quoteNumber} onChange={(e) => setForm({ ...form, quoteNumber: e.target.value })} placeholder="e.g. Q-2024-001" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input label="Tax Amount" type="number" value={form.taxAmount} onChange={(e) => setForm({ ...form, taxAmount: e.target.value })} />
            <Input label="Delivery Days" type="number" value={form.deliveryDays} onChange={(e) => setForm({ ...form, deliveryDays: e.target.value })} />
            <Input label="Payment Terms" value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} placeholder="e.g. Net 30" />
          </div>

          <div className="border rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 mb-3">Line Items</h4>
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <span className="text-sm font-medium flex-1">{line.productName}</span>
                <Input type="number" value={line.quantity} onChange={(e) => { const n = [...lines]; n[idx].quantity = e.target.value; setLines(n); }} className="w-20" placeholder="Qty" />
                <Input type="number" value={line.unitPrice} onChange={(e) => { const n = [...lines]; n[idx].unitPrice = e.target.value; setLines(n); }} className="w-28" placeholder="Unit Price" />
                <button onClick={() => removeLine(idx)} className="p-1 text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            <div className="relative mt-2">
              <Input value={productSearch} onChange={(e) => searchProducts(e.target.value)} placeholder="Search product to add..." />
              {productResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg mt-1 shadow-lg max-h-40 overflow-auto">
                  {productResults.map((p: any) => (
                    <button key={p.id} onClick={() => addLine(p)} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b last:border-0">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-slate-400 ml-2">(Cost: {formatCurrency(Number(p.costPrice))})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Save Quote</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={compareOpen} onClose={() => { setCompareOpen(false); setCompareQuotes([]); }} title="Quote Comparison" size="xl">
        <div className="space-y-4">
          {compareQuotes.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No quotes to compare</p>
          ) : (
            <table className="w-full text-sm border">
              <thead><tr className="bg-slate-100">
                <th className="text-left p-2">Supplier</th>
                <th className="text-left p-2">Quote #</th>
                <th className="text-right p-2">Subtotal</th>
                <th className="text-right p-2">Tax</th>
                <th className="text-right p-2">Total</th>
                <th className="text-right p-2">Delivery (days)</th>
                <th className="text-left p-2">Terms</th>
                <th className="text-left p-2">Status</th>
              </tr></thead>
              <tbody>
                {compareQuotes.map((q) => (
                  <tr key={q.id} className="border-t">
                    <td className="p-2 font-medium">{q.supplierName}</td>
                    <td className="p-2 font-mono text-xs">{q.quoteNumber || '-'}</td>
                    <td className="text-right p-2 font-mono">{formatCurrency(Number(q.subtotal))}</td>
                    <td className="text-right p-2 font-mono">{formatCurrency(Number(q.taxAmount))}</td>
                    <td className="text-right p-2 font-mono font-semibold">{formatCurrency(Number(q.total))}</td>
                    <td className="text-right p-2">{q.deliveryDays}</td>
                    <td className="p-2 text-xs">{q.paymentTerms || '-'}</td>
                    <td className="p-2"><Badge variant="secondary">{q.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {compareQuotes.length > 0 && compareQuotes[0]?.lines && (
            <div>
              <h5 className="text-sm font-semibold text-slate-700 mb-2">Line Item Comparison</h5>
              <table className="w-full text-sm border">
                <thead><tr className="bg-slate-100"><th className="text-left p-2">Product</th>
                  {compareQuotes.map(q => <th key={q.id} className="text-right p-2">{q.supplierName}</th>)}
                </tr></thead>
                <tbody>
                  {compareQuotes[0].lines.map((l, idx) => (
                    <tr key={idx} className="border-t">
                      <td className="p-2">{l.productName}</td>
                      {compareQuotes.map(q => (
                        <td key={q.id} className="text-right p-2 font-mono text-xs">
                          Qty: {Number(q.lines?.[idx]?.quantity || 0)} @ {formatCurrency(Number(q.lines?.[idx]?.unitPrice || 0))}<br />
                          <span className="font-semibold">{formatCurrency(Number(q.lines?.[idx]?.total || 0))}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setCompareOpen(false); setCompareQuotes([]); }}>Close</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

export default function ProcurementPage() {
  return (
    <Tabs
      tabs={[
        { id: 'requisitions', label: 'Requisitions', content: <RequisitionsTab /> },
        { id: 'rfqs', label: 'RFQs', content: <RfqsTab /> },
        { id: 'quotes', label: 'Supplier Quotes', content: <SupplierQuotesTab /> },
      ]}
      defaultTab="requisitions"
    />
  );
}
