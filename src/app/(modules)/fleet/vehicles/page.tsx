'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { Truck, Search, ChevronDown, ChevronUp } from 'lucide-react';

interface Vehicle {
  id: string;
  plateNumber: string;
  name: string;
  type: string;
  model: string;
  status: string;
  assignedDriverId: string;
  assignedDriver?: { id: string; name: string };
  mileage: number;
  fuelRate: number;
  lastService: string;
  vin: string;
  year: number;
  color: string;
  fuelType: string;
  tankCapacity: number;
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Active', label: 'Active' },
  { value: 'Maintenance', label: 'Maintenance' },
  { value: 'Out of Service', label: 'Out of Service' },
  { value: 'Idle', label: 'Idle' },
];

const statusColors: Record<string, string> = {
  Active: 'bg-green-100 text-green-800',
  Maintenance: 'bg-yellow-100 text-yellow-800',
  'Out of Service': 'bg-red-100 text-red-800',
  Idle: 'bg-gray-100 text-gray-800',
};

const statusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Active: 'success',
  Maintenance: 'warning',
  'Out of Service': 'destructive',
  Idle: 'secondary',
};

export default function VehiclesPage() {
  const [data, setData] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`/api/fleet/vehicles?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch vehicles', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, statusFilter]);

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Vehicles</h2>
          <p className="text-slate-500 mt-1">Manage your fleet vehicles</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Truck className="h-5 w-5 text-mine-blue-800" />
              Vehicle List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search vehicles..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-48"
                />
              </div>
              <Select
                options={statusOptions}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-40"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Plate Number</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assigned Driver</TableHead>
                <TableHead className="text-right">Mileage</TableHead>
                <TableHead className="text-right">Fuel Rate</TableHead>
                <TableHead>Last Service</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((vehicle) => (
                <>
                  <TableRow
                    key={vehicle.id}
                    className="cursor-pointer"
                    onClick={() => setExpandedId(expandedId === vehicle.id ? null : vehicle.id)}
                  >
                    <TableCell>
                      {expandedId === vehicle.id ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium">{vehicle.plateNumber}</TableCell>
                    <TableCell className="font-medium">{vehicle.name}</TableCell>
                    <TableCell>{vehicle.type}</TableCell>
                    <TableCell className="text-xs text-slate-600">{vehicle.model}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[vehicle.status] || 'default'}>
                        {vehicle.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{vehicle.assignedDriver?.name || '-'}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{vehicle.mileage?.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{vehicle.fuelRate} km/L</TableCell>
                    <TableCell className="text-xs">{vehicle.lastService || '-'}</TableCell>
                  </TableRow>
                  {expandedId === vehicle.id && (
                    <TableRow key={`${vehicle.id}-detail`}>
                      <TableCell colSpan={10} className="bg-slate-50">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3">
                          <div>
                            <p className="text-xs text-slate-500">VIN</p>
                            <p className="text-sm font-mono">{vehicle.vin || '-'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Year</p>
                            <p className="text-sm">{vehicle.year || '-'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Color</p>
                            <p className="text-sm">{vehicle.color || '-'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Fuel Type</p>
                            <p className="text-sm">{vehicle.fuelType || '-'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Tank Capacity</p>
                            <p className="text-sm">{vehicle.tankCapacity ? `${vehicle.tankCapacity}L` : '-'}</p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-slate-400 py-8">No vehicles found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
