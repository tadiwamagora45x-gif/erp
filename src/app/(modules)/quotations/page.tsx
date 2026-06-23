'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { formatCurrency, formatDate } from '@/lib/utils';
import { FileText, Plus, Search, Edit2, Trash2, ArrowRightLeft, ShoppingCart } from 'lucide-react';

interface QuotationLine {
  id?: string;
  productId: string;
  productName: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  quotationDate: string;
  validUntil: string;
  status: string;
  subtotal: number;
  taxAmount: number;
  discount: number;
  total: number;
  currency: string;
  notes: string;
  lines?: QuotationLine[];
}

const emptyForm = {
  customerName: '',
  quotationDate: new Date().toISOString().split('T')[0],
  validUntil: '',
  subtotal: 0,
  taxAmount: 0,
  discount: 0,
  total: 0,
  currency: 'USD',
  notes: '',
};

const emptyLine: QuotationLine = { productId: '', productName: '', description: '', quantity: 1, unitPrice: 0, total: 0 };

const statusOptions = [
  { value: 'Draft', label: 'Draft' },
  { value: 'Sent', label: 'Sent' },
  { value: 'Accepted', label: 'Accepted' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Converted', label: 'Converted' },
  { value: 'Expired', label: 'Expired' },
];

const statusColors: Record<string, string> = {
  Draft: 'default' as any,
  Sent: 'default',
  Accepted: 'success',
  Rejected: 'destructive',
  Converted: 'success',
  Expired: 'warning',
};

export default function QuotationsPage() {
  const [data, setData] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [lines, setLines] = useState<QuotationLine[]>([{ ...emptyLine }]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/quotations?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(Array.isArray(json) ? json : json.items || []);
    } catch (e) {
      console.error('Failed to fetch quotations', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search]);

  const totals = {
    all: data.length,
    draft: data.filter((q) => q.status === 'Draft').length,
    sent: data.filter((q) => q.status === 'Sent').length,
    converted: data.filter((q) => q.status === 'Converted').length,
    totalValue: data.reduce((s, q) => s + Number(q.total || 0), 0),
  };

  const recalcTotals = (ls: QuotationLine[]) => {
    const subtotal = ls.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);
    const total = subtotal - (Number(form.discount) || 0) + (Number(form.taxAmount) || 0);
    setForm((f) => ({ ...f, subtotal, total }));
  };

  const updateLine = (idx: number, field: keyof QuotationLine, value: string | number) => {
    const updated = lines.map((l, i) => {
      if (i !== idx) return l;
      const line = { ...l, [field]: value };
      if (field === 'quantity' || field === 'unitPrice') {
        line.total = (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0);
      }
      return line;
    });
    setLines(updated);
    recalcTotals(updated);
  };

  const addLine = () => setLines([...lines, { ...emptyLine }]);

  const removeLine = (idx: number) => {
    if (lines.length <= 1) return;
    const updated = lines.filter((_, i) => i !== idx);
    setLines(updated);
    recalcTotals(updated);
  };

  const openCreate = () => {
    setEditingQuotation(null);
    setForm(emptyForm);
    setLines([{ ...emptyLine }]);
    setDialogOpen(true);
  };

  const openEdit = (quote: Quotation) => {
    setEditingQuotation(quote);
    setForm({
      customerName: quote.customerName,
      quotationDate: quote.quotationDate,
      validUntil: quote.validUntil || '',
      subtotal: Number(quote.subtotal) || 0,
      taxAmount: Number(quote.taxAmount) || 0,
      discount: Number(quote.discount) || 0,
      total: Number(quote.total) || 0,
      currency: quote.currency || 'USD',
      notes: quote.notes || '',
    });
    if (quote.lines && quote.lines.length > 0) {
      setLines(quote.lines.map((l) => ({ ...l, quantity: Number(l.quantity), unitPrice: Number(l.unitPrice), total: Number(l.total) })));
    } else {
      setLines([{ ...emptyLine }]);
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const payload = { ...form, lines };
      let res;
      if (editingQuotation) {
        res = await fetch(`/api/quotations/${editingQuotation.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/quotations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save quotation');
        return;
      }
      setDialogOpen(false);
      setEditingQuotation(null);
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this quotation?')) return;
    try {
      const res = await fetch(`/api/quotations/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete quotation');
        return;
      }
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    }
  };

  const handleConvertToSO = async (quote: Quotation) => {
    if (!confirm(`Convert quotation ${quote.quotationNumber} to a Sales Order?`)) return;
    try {
      const res = await fetch(`/api/inventory/sales-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: (quote as any).customerId,
          customerName: quote.customerName,
          orderDate: new Date().toISOString().split('T')[0],
          subtotal: quote.subtotal,
          taxAmount: quote.taxAmount,
          discount: quote.discount,
          total: quote.total,
          currency: quote.currency || 'USD',
          notes: `Converted from ${quote.quotationNumber}`,
          lines: (quote.lines || []).map((l) => ({
            productId: l.productId,
            productName: l.productName,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            total: l.total,
          })),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Conversion failed' }));
        alert(err.error || 'Failed to convert to Sales Order');
        return;
      }
      const so = await res.json();
      await fetch(`/api/quotations/${quote.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Converted' }),
      });
      alert(`Converted to Sales Order ${so.orderNumber}`);
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    }
  };

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Quotations</h2>
          <p className="text-slate-500 mt-1">Create and manage customer quotations</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Quotation
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Total</p><p className="text-xl font-bold text-slate-900">{totals.all}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Draft</p><p className="text-xl font-bold text-slate-600">{totals.draft}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Sent</p><p className="text-xl font-bold text-mine-blue-800">{totals.sent}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Converted</p><p className="text-xl font-bold text-green-600">{totals.converted}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Total Value</p><p className="text-xl font-bold text-mine-blue-800">{formatCurrency(totals.totalValue)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-mine-blue-800" />
              Quotation List
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="text" placeholder="Search quotations..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Quote#</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Valid Until</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((quote) => (
                <TableRow key={quote.id}>
                  <TableCell className="font-mono text-xs font-medium">{quote.quotationNumber}</TableCell>
                  <TableCell className="font-medium">{quote.customerName}</TableCell>
                  <TableCell className="text-xs">{quote.quotationDate}</TableCell>
                  <TableCell className="text-xs">{quote.validUntil || '-'}</TableCell>
                  <TableCell className="text-right font-mono font-semibold">{formatCurrency(Number(quote.total), quote.currency || 'USD')}</TableCell>
                  <TableCell><Badge variant={statusColors[quote.status] || 'default' as any}>{quote.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {quote.status !== 'Converted' && (
                        <button onClick={() => handleConvertToSO(quote)} className="p-1.5 hover:bg-green-50 rounded" title="Convert to Sales Order"><ArrowRightLeft className="h-4 w-4 text-green-500" /></button>
                      )}
                      <button onClick={() => openEdit(quote)} className="p-1.5 hover:bg-slate-100 rounded"><Edit2 className="h-4 w-4 text-slate-400" /></button>
                      <button onClick={() => handleDelete(quote.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-slate-500 py-8">No quotations found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingQuotation(null); }} title={editingQuotation ? 'Edit Quotation' : 'New Quotation'} size="xl">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Input label="Customer Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Customer name" />
            <Input label="Quotation Date" type="date" value={form.quotationDate} onChange={(e) => setForm({ ...form, quotationDate: e.target.value })} />
            <Input label="Valid Until" type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} />
          </div>

          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">Line Items</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <input type="text" placeholder="Product name" value={line.productName} onChange={(e) => updateLine(idx, 'productName', e.target.value)} className="w-full text-sm border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-mine-blue-500" />
                    </TableCell>
                    <TableCell>
                      <input type="text" placeholder="Description" value={line.description} onChange={(e) => updateLine(idx, 'description', e.target.value)} className="w-full text-sm border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-mine-blue-500" />
                    </TableCell>
                    <TableCell>
                      <input type="number" min="0" step="0.01" value={line.quantity} onChange={(e) => updateLine(idx, 'quantity', e.target.value)} className="w-20 text-right text-sm border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-mine-blue-500" />
                    </TableCell>
                    <TableCell>
                      <input type="number" min="0" step="0.01" value={line.unitPrice} onChange={(e) => updateLine(idx, 'unitPrice', e.target.value)} className="w-24 text-right text-sm border border-slate-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-mine-blue-500" />
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">{formatCurrency(line.total)}</TableCell>
                    <TableCell>
                      <button onClick={() => removeLine(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="h-3 w-3 text-red-400" /></button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <button onClick={addLine} className="mt-2 text-sm text-mine-blue-800 hover:underline">+ Add Line</button>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Input label="Discount ($)" type="number" min="0" step="0.01" value={form.discount} onChange={(e) => { const v = parseFloat(e.target.value) || 0; setForm((f) => ({ ...f, discount: v, total: Number(form.subtotal) - v + Number(form.taxAmount) })); }} />
            <Input label="Tax ($)" type="number" min="0" step="0.01" value={form.taxAmount} onChange={(e) => { const v = parseFloat(e.target.value) || 0; setForm((f) => ({ ...f, taxAmount: v, total: Number(form.subtotal) - Number(form.discount) + v })); }} />
            <div className="flex items-end">
              <div className="w-full">
                <p className="text-xs text-slate-500">Total</p>
                <p className="text-lg font-bold text-slate-900">{formatCurrency(form.total, form.currency)}</p>
              </div>
            </div>
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingQuotation(null); }}>Cancel</Button>
          <Button onClick={handleSave}>{editingQuotation ? 'Update' : 'Create Quotation'}</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

