'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Loader } from '@/components/ui/loader';
import { Route, Search, DollarSign, CheckCircle, Clock, List } from 'lucide-react';

interface Trip {
  id: string;
  tripNumber: string;
  title: string;
  vehicleId: string;
  vehicle?: { id: string; plateNumber: string };
  driverId: string;
  driver?: { id: string; name: string };
  source: string;
  destination: string;
  status: string;
  revenue: number;
  date: string;
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Planned', label: 'Planned' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const statusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Planned: 'default',
  'In Progress': 'warning',
  Completed: 'success',
  Cancelled: 'destructive',
};

export default function TripsPage() {
  const [data, setData] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/fleet/trips?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch trips', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, statusFilter]);

  if (loading) return <div className="p-6"><Loader /></div>;

  const totalTrips = data.length;
  const completedTrips = data.filter(t => t.status === 'Completed').length;
  const inProgressTrips = data.filter(t => t.status === 'In Progress').length;
  const totalRevenue = data.reduce((s, t) => s + (t.revenue || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Trips</h2>
          <p className="text-slate-500 mt-1">Track and manage fleet trips</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <List className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Total Trips</p>
            </div>
            <p className="text-xl font-bold text-slate-900">{totalTrips}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Completed</p>
            </div>
            <p className="text-xl font-bold text-green-600">{completedTrips}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-slate-500">In Progress</p>
            </div>
            <p className="text-xl font-bold text-yellow-600">{inProgressTrips}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-blue-600" />
              <p className="text-sm text-slate-500">Total Revenue</p>
            </div>
            <p className="text-xl font-bold text-blue-600">${totalRevenue.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Route className="h-5 w-5 text-mine-blue-800" />
              Trip List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search trips..."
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
                <TableHead>Trip #</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Vehicle</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead>Source → Destination</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell className="font-mono text-xs">{trip.tripNumber}</TableCell>
                  <TableCell className="font-medium">{trip.title}</TableCell>
                  <TableCell className="font-mono text-xs">{trip.vehicle?.plateNumber || '-'}</TableCell>
                  <TableCell className="text-xs">{trip.driver?.name || '-'}</TableCell>
                  <TableCell className="text-xs">{trip.source} → {trip.destination}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant[trip.status] || 'default'}>
                      {trip.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">${(trip.revenue || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-xs">{trip.date}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-400 py-8">No trips found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
