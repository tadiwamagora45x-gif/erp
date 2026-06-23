'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import { Select } from '@/components/ui/select';
import {
  Smartphone, Wifi, WifiOff, ShoppingCart, Users, DollarSign,
  RefreshCw, Clock, UserX, Search, Package, Eye, ExternalLink, Trash2,
} from 'lucide-react';

export default function MobilePOSPage() {
  const [tab, setTab] = useState<'devices' | 'sales' | 'users'>('devices');
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState<any>({});
  const [devices, setDevices] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [deviceDetailOpen, setDeviceDetailOpen] = useState(false);
  const [searchDevice, setSearchDevice] = useState('');
  const [salesFilter, setSalesFilter] = useState('all');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    const res = await fetch('/api/mobile/device');
    const data = await res.json();
    if (!data.error) {
      setKpis(data.kpis || {});
      setDevices(data.devices || []);
    }
    setLoading(false);
  };

  const fetchSales = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (salesFilter !== 'all') params.set('deviceId', salesFilter);
    const res = await fetch(`/api/mobile/sales?${params.toString()}`);
    const data = await res.json();
    setSales(data.items || []);
    setLoading(false);
  };

  const openDeviceDetail = async (deviceId: string) => {
    setLoading(true);
    const res = await fetch(`/api/mobile/device?deviceId=${deviceId}`);
    const data = await res.json();
    setSelectedDevice(data);
    setDeviceDetailOpen(true);
    setLoading(false);
  };

  const deleteUser = async (userId: string) => {
    await fetch(`/api/mobile/users/${userId}`, { method: 'DELETE' });
    setConfirmDelete(null);
    if (selectedDevice) openDeviceDetail(selectedDevice.deviceId);
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => { if (tab === 'sales') fetchSales(); }, [tab, salesFilter]);

  const formatCurrency = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const timeAgo = (d: string) => {
    const diff = (Date.now() - new Date(d).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Mobile POS</h2>
          <p className="text-slate-500 mt-1">Device management, sales tracking, and user administration</p>
        </div>
        <Button variant="secondary" size="sm" onClick={fetchData}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Devices', value: kpis.totalDevices || 0, icon: Smartphone, color: 'text-blue-600' },
          { label: 'Online', value: kpis.onlineDevices || 0, icon: Wifi, color: 'text-green-600' },
          { label: 'Offline', value: kpis.offlineDevices || 0, icon: WifiOff, color: 'text-red-600' },
          { label: 'Total Sales', value: formatCurrency(kpis.totalSales || 0), icon: DollarSign, color: 'text-amber-600' },
          { label: 'Total Orders', value: kpis.totalSalesCount || 0, icon: ShoppingCart, color: 'text-purple-600' },
          { label: 'Orders Today', value: kpis.ordersToday || 0, icon: Clock, color: 'text-indigo-600' },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-500 font-bold">{stat.label}</p>
                  <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
                </div>
                <stat.icon className={`h-7 w-7 ${stat.color} opacity-20`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
        {[
          { id: 'devices' as const, label: 'Devices', icon: Smartphone },
          { id: 'sales' as const, label: 'Sales Records', icon: ShoppingCart },
          { id: 'users' as const, label: 'Device Users', icon: Users },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              tab === t.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader /></div>
      ) : (
        <>
          {/* Devices Tab */}
          {tab === 'devices' && (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200">
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Device</th>
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Status</th>
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Sync</th>
                      <th className="text-center py-3 px-4 text-xs font-mono uppercase text-slate-500">Users</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Orders</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Sales</th>
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Last Seen</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices.map((d) => (
                      <tr key={d.deviceId} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Smartphone className="h-4 w-4 text-slate-400" />
                            <div>
                              <p className="font-semibold text-sm">{d.deviceName}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{d.deviceId?.slice(0, 16)}...</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={d.isOnline ? 'success' : ('destructive' as any)}>
                            {d.isOnline ? <><Wifi className="h-3 w-3 mr-1 inline" /> Online</> : <><WifiOff className="h-3 w-3 mr-1 inline" /> Offline</>}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={d.syncStatus === 'synced' ? 'success' : ('warning' as any) as any}>
                            {d.syncStatus}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center font-semibold">{d._count?.users || 0}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold">{d.totalOrders}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600">{formatCurrency(Number(d.totalSales))}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">{timeAgo(d.lastSeenAt)}</td>
                        <td className="py-3 px-4 text-right">
                          <button onClick={() => openDeviceDetail(d.deviceId)} className="p-1.5 hover:bg-slate-100 rounded">
                            <Eye className="h-4 w-4 text-slate-400" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {devices.length === 0 && (
                  <div className="text-center py-12 text-slate-400">
                    <Smartphone className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">No devices registered yet</p>
                    <p className="text-xs mt-1">Devices will appear here when the mPOS app connects</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Sales Tab */}
          {tab === 'sales' && (
            <>
              <div className="w-48">
                <Select
                  options={[{ value: 'all', label: 'All Devices' }, ...devices.map(d => ({ value: d.deviceId, label: d.deviceName }))]}
                  value={salesFilter}
                  onChange={(e) => setSalesFilter(e.target.value)}
                />
              </div>
              <Card>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200">
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Order #</th>
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Customer</th>
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Rep</th>
                        <th className="text-center py-3 px-4 text-xs font-mono uppercase text-slate-500">Items</th>
                        <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Total</th>
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Status</th>
                        <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((s) => (
                        <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-xs font-semibold">{s.orderNumber}</td>
                          <td className="py-3 px-4 font-medium">{s.customerName}</td>
                          <td className="py-3 px-4 text-slate-500">{s.salesRepName || '-'}</td>
                          <td className="py-3 px-4 text-center">{s.itemsCount}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold">{formatCurrency(Number(s.grandTotal))}</td>
                          <td className="py-3 px-4"><Badge variant={s.status === 'confirmed' ? 'success' : ('warning' as any) as any}>{s.status}</Badge></td>
                          <td className="py-3 px-4 text-xs text-slate-500">{timeAgo(s.soldAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {sales.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                      <ShoppingCart className="h-12 w-12 mx-auto mb-3 opacity-20" />
                      <p className="text-sm">No sales records</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}

          {/* Users Tab */}
          {tab === 'users' && (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200">
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">User</th>
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Device</th>
                      <th className="text-left py-3 px-4 text-xs font-mono uppercase text-slate-500">Role</th>
                      <th className="text-center py-3 px-4 text-xs font-mono uppercase text-slate-500">Status</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Orders</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Sales</th>
                      <th className="text-right py-3 px-4 text-xs font-mono uppercase text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices.flatMap((d) => (d.users || []).map((u: any) => (
                      <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Users className="h-4 w-4 text-slate-400" />
                            <div>
                              <p className="font-semibold text-sm">{u.displayName}</p>
                              <p className="text-[10px] text-slate-400 font-mono">@{u.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{d.deviceName}</td>
                        <td className="py-3 px-4"><Badge variant={'default' as any}>{u.role}</Badge></td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={u.isActive ? 'success' : ('destructive' as any) as any}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                        </td>
                        <td className="py-3 px-4 text-right font-mono">{u.totalOrders}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600">{formatCurrency(Number(u.totalSales))}</td>
                        <td className="py-3 px-4 text-right">
                          <button onClick={() => setConfirmDelete(u.id)} className="p-1.5 hover:bg-red-50 rounded text-red-400">
                            <UserX className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
                {devices.flatMap(d => d.users || []).length === 0 && (
                  <div className="text-center py-12 text-slate-400">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">No mobile users found</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Device Detail Dialog */}
      <Dialog open={deviceDetailOpen} onClose={() => setDeviceDetailOpen(false)} title={selectedDevice?.deviceName || 'Device'} size="lg">
        {selectedDevice && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Platform</p>
                <p className="font-semibold">{selectedDevice.platform}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Status</p>
                <Badge variant={selectedDevice.isOnline ? 'success' : ('destructive' as any) as any}>{selectedDevice.isOnline ? 'Online' : 'Offline'}</Badge>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Sync</p>
                <Badge variant={selectedDevice.syncStatus === 'synced' ? 'success' : ('warning' as any) as any}>{selectedDevice.syncStatus}</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Total Orders</p>
                <p className="text-xl font-bold">{selectedDevice.totalOrders}</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg">
                <p className="text-xs text-slate-500">Total Sales</p>
                <p className="text-xl font-bold text-amber-600">{formatCurrency(Number(selectedDevice.totalSales))}</p>
              </div>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg">
              <p className="text-xs text-slate-500">Last Seen</p>
              <p className="font-semibold">{new Date(selectedDevice.lastSeenAt).toLocaleString()}</p>
            </div>

            {/* Device Users */}
            <div className="border-t pt-3">
              <p className="text-sm font-semibold mb-2 flex items-center gap-2"><Users className="h-4 w-4" /> Users on this device</p>
              {(selectedDevice.users || []).map((u: any) => (
                <div key={u.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium text-sm">{u.displayName}</p>
                    <p className="text-xs text-slate-500">@{u.username} · {u.role}</p>
                  </div>
                  <button onClick={() => setConfirmDelete(u.id)} className="p-1 text-red-400 hover:bg-red-50 rounded">
                    <UserX className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Recent Sales */}
            <div className="border-t pt-3">
              <p className="text-sm font-semibold mb-2 flex items-center gap-2"><ShoppingCart className="h-4 w-4" /> Recent Sales</p>
              {(selectedDevice.sales || []).slice(0, 10).map((s: any) => (
                <div key={s.id} className="flex items-center justify-between py-2 border-b last:border-0 text-sm">
                  <div>
                    <p className="font-mono text-xs">{s.orderNumber}</p>
                    <p className="text-slate-500">{s.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{formatCurrency(Number(s.grandTotal))}</p>
                    <p className="text-xs text-slate-400">{timeAgo(s.soldAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setDeviceDetailOpen(false)}>Close</Button>
        </DialogFooter>
      </Dialog>

      {/* Confirm Delete User Dialog */}
      <Dialog open={!!confirmDelete} onClose={() => setConfirmDelete(null)} title="Remove User" size="sm">
        <p className="text-sm text-slate-600 mb-4">This will deactivate the user from the device. The user can still sign in but their access will be restricted.</p>
        <DialogFooter>
          <Button variant="outline" onClick={() => setConfirmDelete(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => confirmDelete && deleteUser(confirmDelete)}>
            <UserX className="h-4 w-4 mr-2" /> Remove User
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}


