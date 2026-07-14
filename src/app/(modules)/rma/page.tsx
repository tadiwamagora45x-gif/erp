'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { formatCurrency } from '@/lib/utils';
import { Undo2, Plus, Search, Eye, Trash2, CheckCircle, XCircle } from 'lucide-react';

interface RmaLine {
  productName: string;
  quantity: number;
  unitPrice: number;
  reason: string;
  condition: string;
}

interface Rma {
  id: string;
  rmaNumber: string;
  salesOrderId: string;
  customerName: string;
  returnReason: string;
  status: string;
  inspectionNotes: string;
  inspectedBy: string;
  resolution: string;
  creditNoteAmount: number;
  createdAt: string;
  lines: RmaLine[];
}

const statusColors: Record<string, 'default' | 'warning' | 'success' | 'destructive' | 'secondary'> = {
  Pending: 'default',
  Inspected: 'warning',
  Approved: 'success',
  Rejected: 'destructive',
  Refunded: 'secondary',
};

const emptyForm = { customerName: '', salesOrderId: '', returnReason: '' };
const emptyInspection = { inspectionNotes: '', inspectedBy: '', resolution: '', creditNoteAmount: '0' };

export default function RmaPage() {
  const [data, setData] = useState<Rma[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [lines, setLines] = useState<{ productName: string; quantity: string; unitPrice: string; reason: string; condition: string }[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<any[]>([]);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedRma, setSelectedRma] = useState<Rma | null>(null);
  const [inspectionForm, setInspectionForm] = useState(emptyInspection);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/rma?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) { console.error('Failed to fetch RMAs', e); }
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
      unitPrice: product?.sellingPrice?.toString() || '0',
      reason: '',
      condition: 'Used',
    }]);
    setProductSearch('');
    setProductResults([]);
  };

  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/rma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, lines }),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Create failed' })); alert(err.error); return; }
      setDialogOpen(false);
      setForm(emptyForm);
      setLines([]);
      fetchData();
    } catch { alert('Network error.'); }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/rma/${id}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const rma = await res.json();
      setSelectedRma(rma);
      setInspectionForm({
        inspectionNotes: rma.inspectionNotes || '',
        inspectedBy: rma.inspectedBy || '',
        resolution: rma.resolution || '',
        creditNoteAmount: rma.creditNoteAmount?.toString() || '0',
      });
      setDetailOpen(true);
    } catch { alert('Failed to load RMA details'); }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/rma/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) { alert('Failed to update status'); return; }
      fetchData();
      if (detailOpen) {
        const updated = await res.json();
        setSelectedRma(updated);
      }
    } catch { alert('Network error.'); }
  };

  const handleInspection = async () => {
    if (!selectedRma) return;
    try {
      const res = await fetch(`/api/rma/${selectedRma.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...inspectionForm,
          creditNoteAmount: parseFloat(inspectionForm.creditNoteAmount) || 0,
          status: 'Inspected',
        }),
      });
      if (!res.ok) { alert('Failed to save inspection'); return; }
      const updated = await res.json();
      setSelectedRma(updated);
      fetchData();
    } catch { alert('Network error.'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this RMA?')) return;
    await fetch(`/api/rma/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const totalReturns = data.length;
  const pendingInspection = data.filter(r => r.status === 'Pending').length;
  const approvedCount = data.filter(r => r.status === 'Approved').length;
  const rejectedCount = data.filter(r => r.status === 'Rejected').length;
  const totalCreditNotes = data.reduce((s, r) => s + Number(r.creditNoteAmount || 0), 0);

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">RMA / Returns</h2>
          <p className="text-slate-500 mt-1">Manage return merchandise authorizations</p>
        </div>
        <Button onClick={() => { setForm(emptyForm); setLines([]); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />New Return
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Total Returns</p><p className="text-xl font-bold text-slate-900">{totalReturns}</p></div>
          <div className="p-2 bg-blue-50 rounded-lg"><Undo2 className="h-5 w-5 text-mine-blue-800" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Pending Inspection</p><p className="text-xl font-bold text-amber-600">{pendingInspection}</p></div>
          <div className="p-2 bg-amber-50 rounded-lg"><Undo2 className="h-5 w-5 text-amber-600" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Approved</p><p className="text-xl font-bold text-green-600">{approvedCount}</p></div>
          <div className="p-2 bg-green-50 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Rejected</p><p className="text-xl font-bold text-red-600">{rejectedCount}</p></div>
          <div className="p-2 bg-red-50 rounded-lg"><XCircle className="h-5 w-5 text-red-600" /></div>
        </CardContent></Card>
        <Card><CardContent className="p-4 flex items-center justify-between">
          <div><p className="text-sm text-slate-500">Total Credit Notes</p><p className="text-xl font-bold text-purple-600">{formatCurrency(totalCreditNotes)}</p></div>
          <div className="p-2 bg-purple-50 rounded-lg"><Undo2 className="h-5 w-5 text-purple-600" /></div>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2"><Undo2 className="h-5 w-5 text-mine-blue-800" />Returns</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input type="text" placeholder="Search RMA# or customer..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
              </div>
              <Select options={[{ value: '', label: 'All Status' }, { value: 'Pending', label: 'Pending' }, { value: 'Inspected', label: 'Inspected' }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'Refunded', label: 'Refunded' }]} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-36" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>RMA #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Sales Order</TableHead>
                <TableHead>Return Reason</TableHead>
                <TableHead className="text-right">Credit Note</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((rma) => (
                <TableRow key={rma.id}>
                  <TableCell className="font-mono text-sm font-medium">{rma.rmaNumber}</TableCell>
                  <TableCell>{rma.customerName}</TableCell>
                  <TableCell className="font-mono text-xs">{rma.salesOrderId || '-'}</TableCell>
                  <TableCell className="text-xs max-w-[150px] truncate">{rma.returnReason}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(Number(rma.creditNoteAmount))}</TableCell>
                  <TableCell><Badge variant={statusColors[rma.status] || 'default'}>{rma.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openDetail(rma.id)} className="p-1.5 hover:bg-slate-100 rounded"><Eye className="h-4 w-4 text-slate-400" /></button>
                      {rma.status === 'Pending' && <button onClick={() => updateStatus(rma.id, 'Approved')} className="px-2 py-1 text-xs bg-green-50 hover:bg-green-100 text-green-600 rounded">Approve</button>}
                      {rma.status === 'Pending' && <button onClick={() => updateStatus(rma.id, 'Rejected')} className="px-2 py-1 text-xs bg-red-50 hover:bg-red-100 text-red-600 rounded">Reject</button>}
                      {rma.status === 'Approved' && <button onClick={() => updateStatus(rma.id, 'Refunded')} className="px-2 py-1 text-xs bg-purple-50 hover:bg-purple-100 text-purple-600 rounded">Refund</button>}
                      <button onClick={() => handleDelete(rma.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-500 py-8">No returns found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Return (RMA)" size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Customer Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="e.g. Acme Corp" />
            <Input label="Sales Order #" value={form.salesOrderId} onChange={(e) => setForm({ ...form, salesOrderId: e.target.value })} placeholder="Optional" />
          </div>
          <Input label="Return Reason *" value={form.returnReason} onChange={(e) => setForm({ ...form, returnReason: e.target.value })} placeholder="e.g. Product defective" />

          <div className="border rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 mb-3">Return Line Items</h4>
            {lines.map((line, idx) => (
              <div key={idx} className="mb-3 pb-3 border-b last:border-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium flex-1">{line.productName}</span>
                  <Input type="number" value={line.quantity} onChange={(e) => { const n = [...lines]; n[idx].quantity = e.target.value; setLines(n); }} className="w-20" placeholder="Qty" />
                  <Input type="number" value={line.unitPrice} onChange={(e) => { const n = [...lines]; n[idx].unitPrice = e.target.value; setLines(n); }} className="w-28" placeholder="Unit Price" />
                  <button onClick={() => removeLine(idx)} className="p-1 text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="flex items-center gap-2">
                  <Input value={line.reason} onChange={(e) => { const n = [...lines]; n[idx].reason = e.target.value; setLines(n); }} className="flex-1" placeholder="Line reason (optional)" />
                  <Select options={[{ value: 'Used', label: 'Used' }, { value: 'Damaged', label: 'Damaged' }, { value: 'Defective', label: 'Defective' }]} value={line.condition} onChange={(e) => { const n = [...lines]; n[idx].condition = e.target.value; setLines(n); }} className="w-32" />
                </div>
              </div>
            ))}
            <div className="relative mt-2">
              <Input value={productSearch} onChange={(e) => searchProducts(e.target.value)} placeholder="Search product to add..." />
              {productResults.length > 0 && (
                <div className="absolute z-10 w-full bg-white border border-slate-200 rounded-lg mt-1 shadow-lg max-h-40 overflow-auto">
                  {productResults.map((p: any) => (
                    <button key={p.id} onClick={() => addLine(p)} className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 border-b last:border-0">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-slate-400 ml-2">(Price: {formatCurrency(Number(p.sellingPrice))})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create RMA</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={detailOpen} onClose={() => { setDetailOpen(false); setSelectedRma(null); }} title={`RMA ${selectedRma?.rmaNumber || ''}`} size="xl">
        {selectedRma && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">RMA Number</p>
                <p className="font-mono text-sm font-medium">{selectedRma.rmaNumber}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Status</p>
                <Badge variant={statusColors[selectedRma.status] || 'default'}>{selectedRma.status}</Badge>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Customer</p>
                <p className="text-sm font-medium">{selectedRma.customerName}</p>
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-50 border-b"><th className="text-left p-2 font-medium text-slate-600">Product</th><th className="text-right p-2 font-medium text-slate-600">Qty</th><th className="text-right p-2 font-medium text-slate-600">Unit Price</th><th className="text-left p-2 font-medium text-slate-600">Condition</th><th className="text-left p-2 font-medium text-slate-600">Reason</th></tr></thead>
                <tbody>
                  {selectedRma.lines?.map((line: any, idx: number) => (
                    <tr key={idx} className="border-b last:border-0">
                      <td className="p-2">{line.productName}</td>
                      <td className="text-right p-2 font-mono">{Number(line.quantity)}</td>
                      <td className="text-right p-2 font-mono">{formatCurrency(Number(line.unitPrice))}</td>
                      <td className="p-2"><Badge variant={line.condition === 'Defective' ? 'destructive' : line.condition === 'Damaged' ? 'warning' : 'default'}>{line.condition}</Badge></td>
                      <td className="p-2 text-xs">{line.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border rounded-lg p-4 bg-slate-50">
              <h5 className="text-sm font-semibold text-slate-700 mb-3">Inspection Details</h5>
              <div className="grid grid-cols-2 gap-4">
                <Input label="Inspector" value={inspectionForm.inspectedBy} onChange={(e) => setInspectionForm({ ...inspectionForm, inspectedBy: e.target.value })} placeholder="Inspector name" />
                <Input label="Credit Note Amount" type="number" value={inspectionForm.creditNoteAmount} onChange={(e) => setInspectionForm({ ...inspectionForm, creditNoteAmount: e.target.value })} />
              </div>
              <div className="mt-3">
                <Input label="Inspection Notes" value={inspectionForm.inspectionNotes} onChange={(e) => setInspectionForm({ ...inspectionForm, inspectionNotes: e.target.value })} placeholder="Describe findings..." />
              </div>
              <div className="mt-3">
                <Input label="Resolution" value={inspectionForm.resolution} onChange={(e) => setInspectionForm({ ...inspectionForm, resolution: e.target.value })} placeholder="e.g. Replace, refund, repair" />
              </div>
              <div className="flex items-center gap-2 mt-4">
                <Button variant="outline" onClick={handleInspection}>Save Inspection</Button>
                {selectedRma.status === 'Inspected' && <Button variant="outline" onClick={() => updateStatus(selectedRma.id, 'Approved')} className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100"><CheckCircle className="h-4 w-4 mr-1" />Approve</Button>}
                {selectedRma.status === 'Inspected' && <Button variant="outline" onClick={() => updateStatus(selectedRma.id, 'Rejected')} className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100"><XCircle className="h-4 w-4 mr-1" />Reject</Button>}
                {selectedRma.status === 'Approved' && <Button variant="outline" onClick={() => updateStatus(selectedRma.id, 'Refunded')} className="bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100">Process Refund</Button>}
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDetailOpen(false); setSelectedRma(null); }}>Close</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
