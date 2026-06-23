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
  Target, Plus, Search, Edit2, Trash2, Phone, Mail, ArrowLeftRight,
} from 'lucide-react';

interface Lead {
  id: string;
  code: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  city: string;
  source: string;
  estimatedValue: number;
  status: string;
  assignedToUserId: string;
  assignedToUser?: { id: string; name: string };
  notes: string;
}

interface User {
  id: string;
  name: string;
}

const sourceOptions = [
  { value: 'Walk-In', label: 'Walk-In' },
  { value: 'Website', label: 'Website' },
  { value: 'WhatsApp', label: 'WhatsApp' },
  { value: 'Phone Call', label: 'Phone Call' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Email', label: 'Email' },
  { value: 'Other', label: 'Other' },
];

const statusOptions = [
  { value: 'New', label: 'New' },
  { value: 'Contacted', label: 'Contacted' },
  { value: 'Qualified', label: 'Qualified' },
  { value: 'Unqualified', label: 'Unqualified' },
  { value: 'Converted', label: 'Converted' },
];

const statusColors: Record<string, string> = {
  New: 'bg-blue-100 text-blue-800',
  Contacted: 'bg-yellow-100 text-yellow-800',
  Qualified: 'bg-green-100 text-green-800',
  Unqualified: 'bg-red-100 text-red-800',
  Converted: 'bg-purple-100 text-purple-800',
};

const sourceColors: Record<string, string> = {
  'Walk-In': 'bg-teal-100 text-teal-800',
  'Website': 'bg-indigo-100 text-indigo-800',
  'WhatsApp': 'bg-emerald-100 text-emerald-800',
  'Phone Call': 'bg-cyan-100 text-cyan-800',
  'Referral': 'bg-violet-100 text-violet-800',
  'Email': 'bg-sky-100 text-sky-800',
  'Other': 'bg-slate-100 text-slate-800',
};

const emptyForm = {
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  city: '',
  source: 'Website',
  estimatedValue: 0,
  assignedToUserId: '',
  notes: '',
};

export default function LeadsPage() {
  const [data, setData] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [myLeads, setMyLeads] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [users, setUsers] = useState<User[]>([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (sourceFilter) params.set('source', sourceFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (myLeads) params.set('myLeads', 'true');
      const res = await fetch(`/api/crm/leads?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch leads', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) {
        const json = await res.json();
        setUsers(json.items || json || []);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchData(); }, [search, sourceFilter, statusFilter, myLeads]);
  useEffect(() => { fetchUsers(); }, []);

  const openCreate = () => {
    setEditingLead(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      companyName: lead.companyName,
      contactPerson: lead.contactPerson || '',
      email: lead.email || '',
      phone: lead.phone || '',
      city: lead.city || '',
      source: lead.source,
      estimatedValue: lead.estimatedValue || 0,
      assignedToUserId: lead.assignedToUserId || '',
      notes: lead.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      let res;
      if (editingLead) {
        res = await fetch(`/api/crm/leads/${editingLead.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch('/api/crm/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save lead');
        return;
      }
      setDialogOpen(false);
      setEditingLead(null);
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const handleConvert = async (lead: Lead) => {
    if (!confirm(`Convert ${lead.companyName} to a customer?`)) return;
    try {
      const res = await fetch(`/api/crm/leads/${lead.id}/convert`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Conversion failed' }));
        alert(err.error || 'Failed to convert lead');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    try {
      const res = await fetch(`/api/crm/leads/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete lead');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const totalLeads = data.length;
  const newLeads = data.filter(l => l.status === 'New').length;
  const qualifiedLeads = data.filter(l => l.status === 'Qualified').length;
  const conversionRate = totalLeads > 0
    ? Math.round((data.filter(l => l.status === 'Converted').length / totalLeads) * 100)
    : 0;

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Leads</h2>
          <p className="text-slate-500 mt-1">Track and manage your sales leads</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Lead
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total Leads</p>
            <p className="text-xl font-bold text-slate-900">{totalLeads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">New</p>
            <p className="text-xl font-bold text-blue-600">{newLeads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Qualified</p>
            <p className="text-xl font-bold text-green-600">{qualifiedLeads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Conversion Rate</p>
            <p className="text-xl font-bold text-mine-blue-800">{conversionRate}%</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5 text-mine-blue-800" />
              Lead List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search leads..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-48"
                />
              </div>
              <Select
                options={[{ value: '', label: 'All Sources' }, ...sourceOptions]}
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="w-36"
              />
              <Select
                options={[{ value: '', label: 'All Statuses' }, ...statusOptions]}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-36"
              />
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={myLeads}
                  onChange={(e) => setMyLeads(e.target.checked)}
                  className="rounded border-slate-300 text-mine-blue-800 focus:ring-mine-blue-500"
                />
                My Leads
              </label>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Email / Phone</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="font-mono text-xs">{lead.code}</TableCell>
                  <TableCell className="font-medium">{lead.companyName}</TableCell>
                  <TableCell className="text-xs text-slate-600">{lead.contactPerson}</TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs">
                      <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{lead.email}</span>
                      <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{lead.phone}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${sourceColors[lead.source] || 'bg-slate-100 text-slate-800'}`}>
                      {lead.source}
                    </span>
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    ${(lead.estimatedValue || 0).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${statusColors[lead.status] || 'bg-slate-100 text-slate-800'}`}>
                      {lead.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {lead.status !== 'Converted' && (
                        <button onClick={() => handleConvert(lead)} className="p-1.5 hover:bg-green-50 rounded" title="Convert to Customer">
                          <ArrowLeftRight className="h-4 w-4 text-green-500" />
                        </button>
                      )}
                      <button onClick={() => openEdit(lead)} className="p-1.5 hover:bg-slate-100 rounded">
                        <Edit2 className="h-4 w-4 text-slate-400" />
                      </button>
                      <button onClick={() => handleDelete(lead.id)} className="p-1.5 hover:bg-red-50 rounded">
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-400 py-8">No leads found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingLead(null); }} title={editingLead ? 'Edit Lead' : 'Add Lead'} size="lg">
        <div className="space-y-4">
          <Input label="Company Name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="e.g. Acme Corp" required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Contact Person" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="Full name" />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@company.com" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+263 71 234 5678" />
            <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Harare" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Source" options={sourceOptions} value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
            <Input label="Estimated Value ($)" type="number" value={form.estimatedValue} onChange={(e) => setForm({ ...form, estimatedValue: Number(e.target.value) })} placeholder="0" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Assigned To"
              options={[{ value: '', label: 'Unassigned' }, ...users.map(u => ({ value: u.id, label: u.name }))]}
              value={form.assignedToUserId}
              onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })}
            />
            <div />
          </div>
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingLead(null); }}>Cancel</Button>
          <Button onClick={handleSave}>{editingLead ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
