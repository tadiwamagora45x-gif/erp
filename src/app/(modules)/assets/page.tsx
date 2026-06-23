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
import { formatCurrency } from '@/lib/utils';
import { HardDrive, Plus, Search, Edit2, Trash2, TrendingDown } from 'lucide-react';

interface Asset {
  id: string;
  assetNumber: string;
  name: string;
  categoryId: string;
  purchaseCost: number;
  currentValue: number;
  accumulatedDep: number;
  depreciationMethod: string;
  usefulLife: number;
  salvageValue: number;
  location: string;
  status: string;
  notes: string;
  purchaseDate: string;
}

const emptyForm = {
  name: '',
  categoryId: '',
  purchaseDate: '',
  purchaseCost: 0,
  salvageValue: 0,
  usefulLife: 5,
  depreciationMethod: 'Straight Line',
  location: '',
  notes: '',
};

const depreciationMethods = [
  { value: 'Straight Line', label: 'Straight Line' },
  { value: 'Declining Balance', label: 'Declining Balance' },
];

const assetStatusColors: Record<string, string> = {
  Active: 'success',
  Disposed: 'destructive',
  'Under Maintenance': 'warning',
  Retired: 'default' as any,
};

export default function AssetsPage() {
  const [data, setData] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [form, setForm] = useState(emptyForm);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/assets?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(Array.isArray(json) ? json : json.items || []);
    } catch (e) {
      console.error('Failed to fetch assets', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search]);

  const totalValue = data.reduce((s, a) => s + Number(a.currentValue || 0), 0);
  const totalCost = data.reduce((s, a) => s + Number(a.purchaseCost || 0), 0);
  const totalMonthlyDep = data.reduce((s, a) => {
    const cost = Number(a.purchaseCost) || 0;
    const salvage = Number(a.salvageValue) || 0;
    const life = Number(a.usefulLife) || 5;
    if (a.depreciationMethod === 'Straight Line') {
      return s + (cost - salvage) / (life * 12);
    }
    return s + (Number(a.currentValue) || 0) * (2 / life) / 12;
  }, 0);

  const openCreate = () => {
    setEditingAsset(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setForm({
      name: asset.name,
      categoryId: asset.categoryId || '',
      purchaseDate: asset.purchaseDate ? new Date(asset.purchaseDate).toISOString().split('T')[0] : '',
      purchaseCost: Number(asset.purchaseCost) || 0,
      salvageValue: Number(asset.salvageValue) || 0,
      usefulLife: Number(asset.usefulLife) || 5,
      depreciationMethod: asset.depreciationMethod || 'Straight Line',
      location: asset.location || '',
      notes: asset.notes || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      let res;
      if (editingAsset) {
        res = await fetch(`/api/assets/${editingAsset.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch('/api/assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save asset');
        return;
      }
      setDialogOpen(false);
      setEditingAsset(null);
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this asset?')) return;
    try {
      const res = await fetch(`/api/assets/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete asset');
        return;
      }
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
          <h2 className="text-2xl font-bold text-slate-900">Fixed Assets</h2>
          <p className="text-slate-500 mt-1">Track and depreciate company assets</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Asset
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Assets</p>
              <p className="text-xl font-bold text-slate-900">{data.length}</p>
            </div>
            <div className="p-2 bg-blue-50 rounded-lg"><HardDrive className="h-5 w-5 text-mine-blue-800" /></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Value</p>
              <p className="text-xl font-bold text-mine-blue-800">{formatCurrency(totalValue)}</p>
            </div>
            <div className="p-2 bg-green-50 rounded-lg"><HardDrive className="h-5 w-5 text-green-600" /></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Monthly Depreciation</p>
              <p className="text-xl font-bold text-amber-600">{formatCurrency(totalMonthlyDep)}</p>
            </div>
            <div className="p-2 bg-amber-50 rounded-lg"><TrendingDown className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-mine-blue-800" />
              Asset Register
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="text" placeholder="Search assets..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Asset#</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Purchase Cost</TableHead>
                <TableHead className="text-right">Current Value</TableHead>
                <TableHead className="text-right">Accum. Dep.</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell className="font-mono text-xs font-medium">{asset.assetNumber}</TableCell>
                  <TableCell className="font-medium">{asset.name}</TableCell>
                  <TableCell className="text-xs text-slate-600">{asset.categoryId || '-'}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(Number(asset.purchaseCost))}</TableCell>
                  <TableCell className="text-right font-mono">{formatCurrency(Number(asset.currentValue))}</TableCell>
                  <TableCell className="text-right font-mono text-amber-600">{formatCurrency(Number(asset.accumulatedDep))}</TableCell>
                  <TableCell><Badge variant={assetStatusColors[asset.status] || 'default' as any}>{asset.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(asset)} className="p-1.5 hover:bg-slate-100 rounded"><Edit2 className="h-4 w-4 text-slate-400" /></button>
                      <button onClick={() => handleDelete(asset.id)} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-slate-500 py-8">No assets found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingAsset(null); }} title={editingAsset ? 'Edit Asset' : 'New Asset'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Asset Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mining Rig X200" />
            <Input label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} placeholder="e.g. Equipment" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Purchase Date" type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
            <Input label="Purchase Cost ($)" type="number" min="0" step="0.01" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: parseFloat(e.target.value) || 0 })} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Input label="Useful Life (years)" type="number" min="1" value={form.usefulLife} onChange={(e) => setForm({ ...form, usefulLife: parseInt(e.target.value) || 0 })} />
            <Input label="Salvage Value ($)" type="number" min="0" step="0.01" value={form.salvageValue} onChange={(e) => setForm({ ...form, salvageValue: parseFloat(e.target.value) || 0 })} />
            <Select label="Depreciation Method" options={depreciationMethods} value={form.depreciationMethod} onChange={(e) => setForm({ ...form, depreciationMethod: e.target.value })} />
          </div>
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Site A, Building 3" />
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Additional notes..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingAsset(null); }}>Cancel</Button>
          <Button onClick={handleSave}>{editingAsset ? 'Update' : 'Create Asset'}</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}

