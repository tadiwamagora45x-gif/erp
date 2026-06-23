'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { formatDate } from '@/lib/utils';
import { Building2, Plus, Search, Mail, Phone, MapPin, Users, Calendar } from 'lucide-react';

interface Company {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  taxNumber: string;
  subscriptionPlan: string;
  status: string;
  createdAt: string;
  _count?: { users: number; branches?: number };
}

const emptyForm = { name: '', email: '', phone: '', address: '', city: '', country: '', taxNumber: '', subscriptionPlan: 'free' };

const planOptions = [
  { value: 'free', label: 'Free' },
  { value: 'starter', label: 'Starter' },
  { value: 'professional', label: 'Professional' },
  { value: 'enterprise', label: 'Enterprise' },
];

const planColors: Record<string, string> = {
  free: 'default' as any,
  starter: 'default',
  professional: 'warning',
  enterprise: 'success',
};

export default function CompaniesPage() {
  const [data, setData] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/admin/companies?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(Array.isArray(json) ? json : json.items || []);
    } catch (e) {
      console.error('Failed to fetch companies', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search]);

  const openCreate = () => {
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openDetail = async (company: Company) => {
    try {
      const res = await fetch(`/api/admin/companies/${company.id}`);
      if (res.ok) {
        const json = await res.json();
        setSelectedCompany(json);
      } else {
        setSelectedCompany(company);
      }
      setDetailOpen(true);
    } catch {
      setSelectedCompany(company);
      setDetailOpen(true);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await fetch('/api/admin/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to create company');
        return;
      }
      setDialogOpen(false);
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6 flex items-center justify-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Companies</h2>
          <p className="text-slate-500 mt-1">Manage all tenant companies</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Company
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total Companies</p>
            <p className="text-xl font-bold text-slate-900">{data.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Active</p>
            <p className="text-xl font-bold text-green-600">{data.filter((c) => c.status === 'active').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Suspended</p>
            <p className="text-xl font-bold text-amber-600">{data.filter((c) => c.status === 'suspended').length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total Users</p>
            <p className="text-xl font-bold text-mine-blue-800">{data.reduce((s, c) => s + (c._count?.users || 0), 0)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-5 w-5 text-mine-blue-800" />
              Company List
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="text" placeholder="Search companies..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Email / Phone</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Users</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((company) => (
                <TableRow key={company.id} className="cursor-pointer hover:bg-mine-blue-50" onClick={() => openDetail(company)}>
                  <TableCell className="font-medium">{company.name}</TableCell>
                  <TableCell className="font-mono text-xs">{company.code}</TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs">
                      {company.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{company.email}</span>}
                      {company.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{company.phone}</span>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={planColors[company.subscriptionPlan] || 'default' as any}>
                      {company.subscriptionPlan}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={company.status === 'active' ? 'success' : 'warning'}>
                      {company.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">{company._count?.users || 0}</TableCell>
                  <TableCell className="text-xs text-slate-500">{formatDate(company.createdAt)}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-500 py-8">No companies found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Company" size="lg">
        <div className="space-y-4">
          <Input label="Company Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mining Corp Ltd" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@company.com" />
            <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+263 71 234 5678" />
          </div>
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street address" />
          <div className="grid grid-cols-2 gap-4">
            <Input label="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Harare" />
            <Input label="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="Zimbabwe" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Tax Number" value={form.taxNumber} onChange={(e) => setForm({ ...form, taxNumber: e.target.value })} placeholder="e.g. 123456789" />
            <Select label="Subscription Plan" options={planOptions} value={form.subscriptionPlan} onChange={(e) => setForm({ ...form, subscriptionPlan: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>Create Company</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={detailOpen} onClose={() => { setDetailOpen(false); setSelectedCompany(null); }} title="Company Details" size="xl">
        {selectedCompany && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500">Company Name</p>
                <p className="font-semibold text-slate-900">{selectedCompany.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Code</p>
                <p className="font-mono text-sm">{selectedCompany.code}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1"><Mail className="h-3 w-3" />Email</p>
                <p className="text-sm">{selectedCompany.email || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1"><Phone className="h-3 w-3" />Phone</p>
                <p className="text-sm">{selectedCompany.phone || '-'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="h-3 w-3" />Address</p>
                <p className="text-sm">{[selectedCompany.address, selectedCompany.city, selectedCompany.country].filter(Boolean).join(', ') || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tax Number</p>
                <p className="text-sm">{selectedCompany.taxNumber || '-'}</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-500">Plan</p>
                <Badge variant={planColors[selectedCompany.subscriptionPlan] || 'default' as any}>{selectedCompany.subscriptionPlan}</Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <Badge variant={selectedCompany.status === 'active' ? 'success' : 'warning'}>{selectedCompany.status}</Badge>
              </div>
              <div>
                <p className="text-xs text-slate-500 flex items-center gap-1"><Users className="h-3 w-3" />Users</p>
                <p className="text-sm font-semibold">{selectedCompany._count?.users || 0}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500 flex items-center gap-1"><Calendar className="h-3 w-3" />Created</p>
              <p className="text-sm">{formatDate(selectedCompany.createdAt)}</p>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}


