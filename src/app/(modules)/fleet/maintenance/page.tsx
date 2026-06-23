'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader } from '@/components/ui/loader';
import { Wrench, Search, DollarSign, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  vehicle?: { id: string; plateNumber: string };
  serviceType: string;
  scheduledDate: string;
  status: string;
  cost: number;
  technician: string;
  notes: string;
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Scheduled', label: 'Scheduled' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const statusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Scheduled: 'warning',
  'In Progress': 'default',
  Completed: 'success',
  Cancelled: 'destructive',
};

const today = new Date().toISOString().split('T')[0];

export default function MaintenancePage() {
  const [data, setData] = useState<MaintenanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/fleet/maintenance?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch maintenance records', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, statusFilter]);

  if (loading) return <div className="p-6"><Loader /></div>;

  const totalRecords = data.length;
  const scheduledCount = data.filter(r => r.status === 'Scheduled').length;
  const overdueCount = data.filter(r => r.status === 'Scheduled' && r.scheduledDate < today).length;
  const totalCost = data.reduce((s, r) => s + (r.cost || 0), 0);

  const isOverdue = (record: MaintenanceRecord) => record.status === 'Scheduled' && record.scheduledDate < today;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Maintenance</h2>
          <p className="text-slate-500 mt-1">Track vehicle maintenance and service records</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Wrench className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Total Records</p>
            </div>
            <p className="text-xl font-bold text-slate-900">{totalRecords}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-slate-500">Scheduled</p>
            </div>
            <p className="text-xl font-bold text-yellow-600">{scheduledCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-slate-500">Overdue</p>
            </div>
            <p className="text-xl font-bold text-red-600">{overdueCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-blue-600" />
              <p className="text-sm text-slate-500">Total Cost</p>
            </div>
            <p className="text-xl font-bold text-blue-600">${totalCost.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Wrench className="h-5 w-5 text-mine-blue-800" />
              Maintenance Records
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search records..."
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
                <TableHead>Vehicle</TableHead>
                <TableHead>Service Type</TableHead>
                <TableHead>Scheduled Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead>Technician</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((record) => (
                <TableRow key={record.id} className={isOverdue(record) ? 'bg-red-50' : ''}>
                  <TableCell className="font-mono text-xs font-medium">{record.vehicle?.plateNumber || '-'}</TableCell>
                  <TableCell>{record.serviceType}</TableCell>
                  <TableCell className={`text-xs ${isOverdue(record) ? 'text-red-600 font-semibold' : ''}`}>
                    {record.scheduledDate}
                    {isOverdue(record) && <span className="ml-2 text-red-500">Overdue</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[record.status] || 'default'}>
                      {record.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">${(record.cost || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-xs">{record.technician || '-'}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-400 py-8">No maintenance records found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
