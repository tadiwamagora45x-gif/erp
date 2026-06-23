'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Loader } from '@/components/ui/loader';
import { Fuel, Search, DollarSign, Gauge, Coins } from 'lucide-react';

interface FuelRecord {
  id: string;
  vehicleId: string;
  vehicle?: { id: string; plateNumber: string };
  date: string;
  driverId: string;
  driver?: { id: string; name: string };
  litres: number;
  cost: number;
  odometer: number;
  location: string;
}

const monthOptions = [
  { value: '', label: 'All Dates' },
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export default function FuelPage() {
  const [data, setData] = useState<FuelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (monthFilter) params.set('month', monthFilter);
      const res = await fetch(`/api/fleet/fuel?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch fuel records', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, monthFilter]);

  if (loading) return <div className="p-6"><Loader /></div>;

  const totalLitres = data.reduce((s, r) => s + (r.litres || 0), 0);
  const totalCost = data.reduce((s, r) => s + (r.cost || 0), 0);
  const totalOdometer = data.reduce((s, r) => s + (r.odometer || 0), 0);
  const avgConsumption = totalOdometer > 0 ? (totalOdometer / totalLitres) : 0;
  const costPerKm = totalOdometer > 0 ? (totalCost / totalOdometer) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Fuel Records</h2>
          <p className="text-slate-500 mt-1">Track fuel consumption and costs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Fuel className="h-4 w-4 text-orange-600" />
              <p className="text-sm text-slate-500">Total Fuel</p>
            </div>
            <p className="text-xl font-bold text-orange-600">{totalLitres.toLocaleString()} L</p>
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
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Gauge className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Avg Consumption</p>
            </div>
            <p className="text-xl font-bold text-green-600">{avgConsumption.toFixed(1)} km/L</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Coins className="h-4 w-4 text-purple-600" />
              <p className="text-sm text-slate-500">Cost per KM</p>
            </div>
            <p className="text-xl font-bold text-purple-600">${costPerKm.toFixed(2)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Fuel className="h-5 w-5 text-mine-blue-800" />
              Fuel Records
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
                options={monthOptions}
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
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
                <TableHead>Date</TableHead>
                <TableHead>Driver</TableHead>
                <TableHead className="text-right">Litres</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Odometer</TableHead>
                <TableHead>Location</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-mono text-xs font-medium">{record.vehicle?.plateNumber || '-'}</TableCell>
                  <TableCell className="text-xs">{record.date}</TableCell>
                  <TableCell className="text-xs">{record.driver?.name || '-'}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{record.litres?.toLocaleString()} L</TableCell>
                  <TableCell className="text-right font-mono font-semibold">${(record.cost || 0).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{record.odometer?.toLocaleString()} km</TableCell>
                  <TableCell className="text-xs">{record.location || '-'}</TableCell>
                </TableRow>
              ))}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-400 py-8">No fuel records found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
