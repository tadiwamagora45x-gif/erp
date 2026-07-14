'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader } from '@/components/ui/loader';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Truck, CheckCircle, Wrench, Fuel, DollarSign, Package, RefreshCw,
} from 'lucide-react';

interface DashboardData {
  totalVehicles: number;
  activeVehicles: number;
  inMaintenance: number;
  monthlyFuel: number;
  monthlyMaintenance: number;
  deliveriesCompleted: number;
  vehicleStatusDistribution: { status: string; count: number }[];
  fuelByMonth: { month: string; cost: number }[];
  maintenanceByMonth: { month: string; cost: number }[];
  recentDeliveries: {
    id: string;
    deliveryNumber: string;
    vehiclePlate: string;
    driverName: string;
    customerName: string;
    status: string;
    date: string;
  }[];
}

const defaultData: DashboardData = {
  totalVehicles: 0,
  activeVehicles: 0,
  inMaintenance: 0,
  monthlyFuel: 0,
  monthlyMaintenance: 0,
  deliveriesCompleted: 0,
  vehicleStatusDistribution: [],
  fuelByMonth: [],
  maintenanceByMonth: [],
  recentDeliveries: [],
};

const statusBarColors: Record<string, string> = {
  Active: 'bg-green-500',
  Maintenance: 'bg-yellow-500',
  'Out of Service': 'bg-red-500',
  Idle: 'bg-gray-400',
};

const deliveryStatusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Pending: 'default',
  Assigned: 'secondary',
  'In Transit': 'warning',
  Delivered: 'success',
  Failed: 'destructive',
};

export default function FleetDashboardPage() {
  const [data, setData] = useState<DashboardData>(defaultData);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/fleet/dashboard');
      if (!res.ok) throw new Error(`Failed: ${res.status}`);
      const json = await res.json();
      console.log('Fleet dashboard data:', json);
      setData({ ...defaultData, ...json });
    } catch (e) {
      console.error('Failed to fetch dashboard data', e);
      alert('Dashboard load error: ' + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const res = await fetch('/api/fleet/sync', { method: 'POST' });
      const json = await res.json().catch(() => ({ message: 'Sync completed' }));
      alert(json.message || 'Sync completed');
      fetchData();
    } catch (e) {
      console.error('Sync failed', e);
      alert('Sync failed. Please try again.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) return <div className="p-6"><Loader /></div>;

  const maxStatusCount = Math.max(...data.vehicleStatusDistribution.map(s => s.count), 1);
  const maxFuelCost = Math.max(...data.fuelByMonth.map(m => m.cost), 1);
  const maxMaintCost = Math.max(...data.maintenanceByMonth.map(m => m.cost), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Fleet Dashboard</h2>
          <p className="text-slate-500 mt-1">Vehicle fleet overview and analytics</p>
        </div>
        <Button onClick={handleSync} loading={syncing}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Sync from FleetCommand
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Truck className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Total Vehicles</p>
            </div>
            <p className="text-xl font-bold text-slate-900">{data.totalVehicles}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Active Vehicles</p>
            </div>
            <p className="text-xl font-bold text-green-600">{data.activeVehicles}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Wrench className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-slate-500">In Maintenance</p>
            </div>
            <p className="text-xl font-bold text-yellow-600">{data.inMaintenance}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Fuel className="h-4 w-4 text-orange-600" />
              <p className="text-sm text-slate-500">Monthly Fuel</p>
            </div>
            <p className="text-xl font-bold text-orange-600">${data.monthlyFuel.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-red-600" />
              <p className="text-sm text-slate-500">Monthly Maintenance</p>
            </div>
            <p className="text-xl font-bold text-red-600">${data.monthlyMaintenance.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Package className="h-4 w-4 text-blue-600" />
              <p className="text-sm text-slate-500">Deliveries Completed</p>
            </div>
            <p className="text-xl font-bold text-blue-600">{data.deliveriesCompleted}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Vehicle Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {data.vehicleStatusDistribution.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="space-y-3">
                {data.vehicleStatusDistribution.map((item) => (
                  <div key={item.status} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 w-28 truncate">{item.status}</span>
                    <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${statusBarColors[item.status] || 'bg-slate-400'}`}
                        style={{ width: `${(item.count / maxStatusCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-700 w-8 text-right">{item.count}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fuel Spend by Month</CardTitle>
          </CardHeader>
          <CardContent>
            {data.fuelByMonth.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="flex items-end justify-around gap-2 h-40">
                {data.fuelByMonth.map((item) => (
                  <div key={item.month} className="flex flex-col items-center gap-1 flex-1">
                    <span className="text-xs font-mono text-slate-700">${item.cost.toLocaleString()}</span>
                    <div className="w-full bg-orange-500 rounded-t" style={{ height: `${(item.cost / maxFuelCost) * 100}%`, minHeight: 4 }} />
                    <span className="text-xs text-slate-500">{item.month}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Maintenance Cost by Month</CardTitle>
          </CardHeader>
          <CardContent>
            {data.maintenanceByMonth.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="flex items-end justify-around gap-2 h-40">
                {data.maintenanceByMonth.map((item) => (
                  <div key={item.month} className="flex flex-col items-center gap-1 flex-1">
                    <span className="text-xs font-mono text-slate-700">${item.cost.toLocaleString()}</span>
                    <div className="w-full bg-red-500 rounded-t" style={{ height: `${(item.cost / maxMaintCost) * 100}%`, minHeight: 4 }} />
                    <span className="text-xs text-slate-500">{item.month}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Deliveries</CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentDeliveries.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No recent deliveries</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Delivery #</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Driver</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentDeliveries.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="font-mono text-xs">{d.deliveryNumber}</TableCell>
                      <TableCell className="text-xs">{d.vehiclePlate}</TableCell>
                      <TableCell className="text-xs">{d.driverName}</TableCell>
                      <TableCell className="text-xs">{d.customerName}</TableCell>
                      <TableCell>
                        <Badge variant={deliveryStatusVariant[d.status] || 'default'} className="text-xs">
                          {d.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
