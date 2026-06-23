'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { Warehouse, Plus, Search, Edit2, Trash2, MapPin, Package } from 'lucide-react';

interface Bin {
  id: string;
  code: string;
  description: string;
}

interface WarehouseItem {
  id: string;
  code: string;
  name: string;
  address: string;
  isActive: boolean;
  bins?: Bin[];
  _count?: { bins: number; stocks: number };
}

const emptyForm = { name: '', address: '' };

export default function WarehousesPage() {
  const [data, setData] = useState<WarehouseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [binsOpen, setBinsOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<WarehouseItem | null>(null);
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/warehouses?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(Array.isArray(json) ? json : json.items || []);
    } catch (e) {
      console.error('Failed to fetch warehouses', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search]);

  const openCreate = () => {
    setEditingWarehouse(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (wh: WarehouseItem) => {
    setEditingWarehouse(wh);
    setForm({ name: wh.name, address: wh.address || '' });
    setDialogOpen(true);
  };

  const openBins = async (wh: WarehouseItem) => {
    try {
      const res = await fetch(`/api/warehouses/${wh.id}`);
      if (res.ok) {
        const json = await res.json();
        setSelectedWarehouse(json);
      } else {
        setSelectedWarehouse(wh);
      }
      setBinsOpen(true);
    } catch {
      setSelectedWarehouse(wh);
      setBinsOpen(true);
    }
  };

  const handleSave = async () => {
    try {
      let res;
      if (editingWarehouse) {
        res = await fetch(`/api/warehouses/${editingWarehouse.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch('/api/warehouses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save warehouse');
        return;
      }
      setDialogOpen(false);
      setEditingWarehouse(null);
      fetchData();
    } catch {
      alert('Network error. Please try again.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this warehouse?')) return;
    try {
      const res = await fetch(`/api/warehouses/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete warehouse');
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
          <h2 className="text-2xl font-bold text-slate-900">Warehouses</h2>
          <p className="text-slate-500 mt-1">Manage warehouse locations and bins</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          New Warehouse
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Warehouses</p>
              <p className="text-xl font-bold text-slate-900">{data.length}</p>
            </div>
            <div className="p-2 bg-blue-50 rounded-lg"><Warehouse className="h-5 w-5 text-mine-blue-800" /></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active</p>
              <p className="text-xl font-bold text-green-600">{data.filter((w) => w.isActive).length}</p>
            </div>
            <div className="p-2 bg-green-50 rounded-lg"><Warehouse className="h-5 w-5 text-green-600" /></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Bins</p>
              <p className="text-xl font-bold text-mine-blue-800">{data.reduce((s, w) => s + (w._count?.bins || 0), 0)}</p>
            </div>
            <div className="p-2 bg-amber-50 rounded-lg"><Package className="h-5 w-5 text-amber-600" /></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Warehouse className="h-5 w-5 text-mine-blue-800" />
              Warehouse List
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input type="text" placeholder="Search warehouses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Bins</TableHead>
                <TableHead className="text-right">Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((wh) => (
                <TableRow key={wh.id} className={!wh.isActive ? 'opacity-60' : ''}>
                  <TableCell className="font-mono text-xs font-medium">{wh.code}</TableCell>
                  <TableCell>
                    <span className="font-medium cursor-pointer text-mine-blue-800 hover:underline" onClick={() => openBins(wh)}>{wh.name}</span>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {wh.address ? <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{wh.address}</span> : '-'}
                  </TableCell>
                  <TableCell className="text-right font-mono">{wh._count?.bins || 0}</TableCell>
                  <TableCell className="text-right font-mono">{wh._count?.stocks || 0}</TableCell>
                  <TableCell>
                    <Badge variant={wh.isActive ? 'success' : 'default' as any}>
                      {wh.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={(e) => { e.stopPropagation(); openBins(wh); }} className="p-1.5 hover:bg-slate-100 rounded" title="View Bins"><Package className="h-4 w-4 text-slate-400" /></button>
                      <button onClick={(e) => { e.stopPropagation(); openEdit(wh); }} className="p-1.5 hover:bg-slate-100 rounded"><Edit2 className="h-4 w-4 text-slate-400" /></button>
                      <button onClick={(e) => { e.stopPropagation(); handleDelete(wh.id); }} className="p-1.5 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4 text-red-400" /></button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-500 py-8">No warehouses found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingWarehouse(null); }} title={editingWarehouse ? 'Edit Warehouse' : 'New Warehouse'} size="md">
        <div className="space-y-4">
          <Input label="Warehouse Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Main Warehouse" />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="e.g. 123 Industrial Road" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingWarehouse(null); }}>Cancel</Button>
          <Button onClick={handleSave}>{editingWarehouse ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </Dialog>

      <Dialog open={binsOpen} onClose={() => { setBinsOpen(false); setSelectedWarehouse(null); }} title={`Bins - ${selectedWarehouse?.name || ''}`} size="lg">
        {selectedWarehouse && (
          <div>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-slate-500">Warehouse Code</p>
                <p className="font-mono text-sm">{selectedWarehouse.code}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Products Stored</p>
                <p className="font-bold text-sm">{selectedWarehouse._count?.stocks || 0}</p>
              </div>
            </div>
            <p className="text-sm font-medium text-slate-700 mb-2">Bins ({selectedWarehouse.bins?.length || 0})</p>
            {selectedWarehouse.bins && selectedWarehouse.bins.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedWarehouse.bins.map((bin) => (
                    <TableRow key={bin.id}>
                      <TableCell className="font-mono text-xs font-medium">{bin.code}</TableCell>
                      <TableCell className="text-sm">{bin.description || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-slate-400 py-4 text-center">No bins configured for this warehouse</p>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}

