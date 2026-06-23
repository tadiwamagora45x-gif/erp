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
import { Package, Plus, Search, CheckCircle, XCircle, Truck, Clock } from 'lucide-react';

interface Delivery {
  id: string;
  deliveryNumber: string;
  salesOrderId: string;
  salesOrder?: { id: string; orderNumber: string };
  vehicleId: string;
  vehicle?: { id: string; plateNumber: string };
  driverId: string;
  driver?: { id: string; name: string };
  customerName: string;
  destination: string;
  scheduledDate: string;
  status: string;
  notes: string;
}

interface SalesOrder {
  id: string;
  orderNumber: string;
  customerName: string;
}

interface Vehicle {
  id: string;
  plateNumber: string;
}

interface Driver {
  id: string;
  name: string;
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Assigned', label: 'Assigned' },
  { value: 'In Transit', label: 'In Transit' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Failed', label: 'Failed' },
];

const statusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Pending: 'default',
  Assigned: 'secondary',
  'In Transit': 'warning',
  Delivered: 'success',
  Failed: 'destructive',
};

const statusFlow: Record<string, string> = {
  Pending: 'Assigned',
  Assigned: 'In Transit',
  'In Transit': 'Delivered',
};

const emptyForm = {
  salesOrderId: '',
  vehicleId: '',
  driverId: '',
  customerName: '',
  destination: '',
  scheduledDate: '',
  notes: '',
};

export default function DeliveriesPage() {
  const [data, setData] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/fleet/deliveries?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch deliveries', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesOrders = async () => {
    try {
      const res = await fetch('/api/inventory/sales-orders');
      if (res.ok) {
        const json = await res.json();
        setSalesOrders(json.items || []);
      }
    } catch { /* ignore */ }
  };

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/fleet/vehicles');
      if (res.ok) {
        const json = await res.json();
        setVehicles(json.items || []);
      }
    } catch { /* ignore */ }
  };

  const fetchDrivers = async () => {
    try {
      const res = await fetch('/api/fleet/drivers');
      if (res.ok) {
        const json = await res.json();
        setDrivers(json.items || []);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchData(); }, [search, statusFilter]);
  useEffect(() => { fetchSalesOrders(); fetchVehicles(); fetchDrivers(); }, []);

  const handleCreate = async () => {
    try {
      const res = await fetch('/api/fleet/deliveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Create failed' }));
        alert(err.error || 'Failed to create delivery');
        return;
      }
      setDialogOpen(false);
      setForm(emptyForm);
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const handleStatusChange = async (delivery: Delivery, newStatus: string) => {
    try {
      const res = await fetch(`/api/fleet/deliveries/${delivery.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Status update failed' }));
        alert(err.error || 'Failed to update status');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  if (loading) return <div className="p-6"><Loader /></div>;

  const totalDeliveries = data.length;
  const inTransit = data.filter(d => d.status === 'In Transit').length;
  const delivered = data.filter(d => d.status === 'Delivered').length;
  const failed = data.filter(d => d.status === 'Failed').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Deliveries</h2>
          <p className="text-slate-500 mt-1">Manage delivery logistics and tracking</p>
        </div>
        <Button onClick={() => { setForm(emptyForm); setDialogOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          New Delivery
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Package className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Total Deliveries</p>
            </div>
            <p className="text-xl font-bold text-slate-900">{totalDeliveries}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Truck className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-slate-500">In Transit</p>
            </div>
            <p className="text-xl font-bold text-yellow-600">{inTransit}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Delivered</p>
            </div>
            <p className="text-xl font-bold text-green-600">{delivered}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-slate-500">Failed</p>
            </div>
            <p className="text-xl font-bold text-red-600">{failed}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-mine-blue-800" />
              Delivery List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search deliveries..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-48"
                />
              </div>
              <Select
                options={statusOptions}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-36"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Delivery #</TableHead>
                <TableHead>Sales Order #</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Scheduled Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((delivery) => (
                <TableRow key={delivery.id}>
                  <TableCell className="font-mono text-xs">{delivery.deliveryNumber}</TableCell>
                  <TableCell className="font-mono text-xs">{delivery.salesOrder?.orderNumber || '-'}</TableCell>
                  <TableCell className="font-mono text-xs">{delivery.vehicle?.plateNumber || '-'}</TableCell>
                  <TableCell className="text-xs">{delivery.driver?.name || '-'}</TableCell>
                  <TableCell className="font-medium text-xs">{delivery.customerName}</TableCell>
                  <TableCell className="text-xs">{delivery.destination}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusVariant[delivery.status] || 'default'}>
                        {delivery.status}
                      </Badge>
                      {statusFlow[delivery.status] && (
                        <select
                          value=""
                          onChange={(e) => {
                            if (e.target.value) handleStatusChange(delivery, e.target.value);
                          }}
                          className="text-xs border border-slate-200 rounded px-1 py-0.5 focus:outline-none focus:ring-1 focus:ring-mine-blue-500"
                        >
                          <option value="">→</option>
                          <option value={statusFlow[delivery.status]}>{statusFlow[delivery.status]}</option>
                          {delivery.status === 'In Transit' && <option value="Failed">Failed</option>}
                        </select>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">{delivery.scheduledDate}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-400 py-8">No deliveries found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="New Delivery" size="lg">
        <div className="space-y-4">
          <Select
            label="Sales Order"
            options={[{ value: '', label: 'Select Sales Order...' }, ...salesOrders.map(so => ({ value: so.id, label: `${so.orderNumber} - ${so.customerName}` }))]}
            value={form.salesOrderId}
            onChange={(e) => setForm({ ...form, salesOrderId: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Vehicle"
              options={[{ value: '', label: 'Select Vehicle...' }, ...vehicles.map(v => ({ value: v.id, label: v.plateNumber }))]}
              value={form.vehicleId}
              onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
            />
            <Select
              label="Driver"
              options={[{ value: '', label: 'Select Driver...' }, ...drivers.map(d => ({ value: d.id, label: d.name }))]}
              value={form.driverId}
              onChange={(e) => setForm({ ...form, driverId: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Customer Name" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="e.g. ABC Corp" required />
            <Input label="Destination" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} placeholder="e.g. 123 Main St, Harare" required />
          </div>
          <Input label="Scheduled Date" type="date" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
          <Input label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Delivery instructions or notes..." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create Delivery</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
