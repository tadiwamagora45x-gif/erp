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
import {
  TrendingUp, Plus, Search, Edit2, Trash2,
} from 'lucide-react';

interface Opportunity {
  id: string;
  code: string;
  title: string;
  customerId: string;
  customer?: { id: string; name: string };
  leadId: string | null;
  lead?: { id: string; companyName: string } | null;
  estimatedValue: number;
  probability: number;
  expectedCloseDate: string;
  stage: string;
  notes: string;
  assignedToUserId: string;
}

interface Customer {
  id: string;
  name: string;
}

interface Lead {
  id: string;
  companyName: string;
}

const stageOptions = [
  { value: 'New', label: 'New' },
  { value: 'Quoted', label: 'Quoted' },
  { value: 'Negotiating', label: 'Negotiating' },
  { value: 'Awaiting Approval', label: 'Awaiting Approval' },
  { value: 'Won', label: 'Won' },
  { value: 'Lost', label: 'Lost' },
];

const stageColors: Record<string, string> = {
  New: 'bg-gray-100 text-gray-800',
  Quoted: 'bg-blue-100 text-blue-800',
  Negotiating: 'bg-yellow-100 text-yellow-800',
  'Awaiting Approval': 'bg-orange-100 text-orange-800',
  Won: 'bg-green-100 text-green-800',
  Lost: 'bg-red-100 text-red-800',
};

const emptyForm = {
  title: '',
  customerId: '',
  leadId: '',
  estimatedValue: 0,
  probability: 50,
  expectedCloseDate: '',
  stage: 'New',
  notes: '',
};

export default function OpportunitiesPage() {
  const [data, setData] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [myOpps, setMyOpps] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (stageFilter) params.set('stage', stageFilter);
      if (myOpps) params.set('myOpportunities', 'true');
      const res = await fetch(`/api/crm/opportunities?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch opportunities', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch('/api/crm/customers');
      if (res.ok) {
        const json = await res.json();
        setCustomers(json.items || []);
      }
    } catch { /* ignore */ }
  };

  const fetchLeads = async () => {
    try {
      const res = await fetch('/api/crm/leads');
      if (res.ok) {
        const json = await res.json();
        setLeads(json.items || []);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchData(); }, [search, stageFilter, myOpps]);
  useEffect(() => { fetchCustomers(); fetchLeads(); }, []);

  const openCreate = () => {
    setEditingOpp(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (opp: Opportunity) => {
    setEditingOpp(opp);
    setForm({
      title: opp.title,
      customerId: opp.customerId || '',
      leadId: opp.leadId || '',
      estimatedValue: opp.estimatedValue || 0,
      probability: opp.probability || 50,
      expectedCloseDate: opp.expectedCloseDate ? opp.expectedCloseDate.split('T')[0] : '',
      stage: opp.stage,
      notes: opp.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      let res;
      if (editingOpp) {
        res = await fetch(`/api/crm/opportunities/${editingOpp.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch('/api/crm/opportunities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save opportunity');
        return;
      }
      setDialogOpen(false);
      setEditingOpp(null);
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this opportunity?')) return;
    try {
      const res = await fetch(`/api/crm/opportunities/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete opportunity');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const totalValue = data.reduce((s, o) => s + (o.estimatedValue || 0), 0);
  const wonValue = data.filter(o => o.stage === 'Won').reduce((s, o) => s + (o.estimatedValue || 0), 0);
  const wonCount = data.filter(o => o.stage === 'Won').length;
  const lostCount = data.filter(o => o.stage === 'Lost').length;
  const avgDealSize = data.length > 0 ? Math.round(totalValue / data.length) : 0;

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Opportunities</h2>
          <p className="text-slate-500 mt-1">Manage your sales pipeline and deals</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Opportunity
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total</p>
            <p className="text-xl font-bold text-slate-900">{data.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Pipeline Value</p>
            <p className="text-xl font-bold text-mine-blue-800">${totalValue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Won Value</p>
            <p className="text-xl font-bold text-green-600">${wonValue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Won Count</p>
            <p className="text-xl font-bold text-green-600">{wonCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Lost Count</p>
            <p className="text-xl font-bold text-red-600">{lostCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Avg Deal Size</p>
            <p className="text-xl font-bold text-slate-900">${avgDealSize.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-mine-blue-800" />
              Opportunity List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search opportunities..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-48"
                />
              </div>
              <Select
                options={[{ value: '', label: 'All Stages' }, ...stageOptions]}
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
                className="w-40"
              />
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={myOpps}
                  onChange={(e) => setMyOpps(e.target.checked)}
                  className="rounded border-slate-300 text-mine-blue-800 focus:ring-mine-blue-500"
                />
                My Opportunities
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead className="text-right">Probability</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Expected Close</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((opp) => (
                <TableRow key={opp.id}>
                  <TableCell className="font-mono text-xs">{opp.code}</TableCell>
                  <TableCell className="font-medium">{opp.title}</TableCell>
                  <TableCell className="text-xs text-slate-600">{opp.customer?.name || '—'}</TableCell>
                  <TableCell>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${stageColors[opp.stage] || 'bg-slate-100 text-slate-800'}`}>
                      {opp.stage}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono">{opp.probability || 0}%</TableCell>
                  <TableCell className="text-right font-mono font-semibold">${(opp.estimatedValue || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {opp.expectedCloseDate ? new Date(opp.expectedCloseDate).toLocaleDateString() : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(opp)} className="p-1.5 hover:bg-slate-100 rounded">
                        <Edit2 className="h-4 w-4 text-slate-400" />
                      </button>
                      <button onClick={() => handleDelete(opp.id)} className="p-1.5 hover:bg-red-50 rounded">
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-400 py-8">No opportunities found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingOpp(null); }} title={editingOpp ? 'Edit Opportunity' : 'Add Opportunity'} size="lg">
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Software Implementation" required />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Customer"
              options={[{ value: '', label: 'Select Customer...' }, ...customers.map(c => ({ value: c.id, label: c.name }))]}
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            />
            <Select
              label="Lead (Optional)"
              options={[{ value: '', label: 'None' }, ...leads.map(l => ({ value: l.id, label: l.companyName }))]}
              value={form.leadId}
              onChange={(e) => setForm({ ...form, leadId: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Estimated Value ($)" type="number" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })} placeholder="0" />
            <Input label="Probability (%)" type="number" min="0" max="100" value={form.probability} onChange={(e) => setForm({ ...form, probability: Number(e.target.value) })} placeholder="50" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Expected Close Date" type="date" value={form.expectedCloseDate} onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })} />
            <Select label="Stage" options={stageOptions} value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} />
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingOpp(null); }}>Cancel</Button>
          <Button onClick={handleSave}>{editingOpp ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
