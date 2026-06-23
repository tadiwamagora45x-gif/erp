'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Select } from '@/components/ui/select';
import { Loader } from '@/components/ui/loader';
import {
  CreditCard, Search, AlertTriangle, CheckCircle, XCircle,
} from 'lucide-react';

interface CreditCustomer {
  id: string;
  code: string;
  name: string;
  balance: number;
  creditLimit: number;
  creditStatus: string;
  isActive: boolean;
}

const creditStatusColors: Record<string, string> = {
  Good: 'bg-green-100 text-green-800',
  Warning: 'bg-yellow-100 text-yellow-800',
  'On Hold': 'bg-red-100 text-red-800',
};

const creditStatusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Good', label: 'Good' },
  { value: 'Warning', label: 'Warning' },
  { value: 'On Hold', label: 'On Hold' },
];

export default function CreditPage() {
  const [data, setData] = useState<CreditCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('creditStatus', statusFilter);
      const res = await fetch(`/api/crm/customers?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData((json.items || []).filter((c: CreditCustomer) => c.creditLimit !== undefined));
    } catch (e) {
      console.error('Failed to fetch credit data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [search, statusFilter]);

  const handleToggleHold = async (customer: CreditCustomer) => {
    const newStatus = customer.creditStatus === 'On Hold' ? 'Good' : 'On Hold';
    const action = newStatus === 'On Hold' ? 'place on hold' : 'remove hold from';
    if (!confirm(`Are you sure you want to ${action} ${customer.name}?`)) return;
    try {
      const res = await fetch(`/api/crm/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creditStatus: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Update failed' }));
        alert(err.error || 'Failed to update credit status');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const totalExposure = data.reduce((s, c) => s + (c.balance || 0), 0);
  const totalCreditLimit = data.reduce((s, c) => s + (c.creditLimit || 0), 0);
  const availableCredit = totalCreditLimit - totalExposure;
  const onHoldCount = data.filter(c => c.creditStatus === 'On Hold').length;

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Credit Control</h2>
          <p className="text-slate-500 mt-1">Monitor customer credit limits and exposure</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total Exposure</p>
            <p className="text-xl font-bold text-mine-blue-800">${totalExposure.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Available Credit</p>
            <p className="text-xl font-bold text-green-600">${availableCredit.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Overdue Amount</p>
            <p className="text-xl font-bold text-red-600">${totalExposure.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Customers on Hold</p>
            <p className="text-xl font-bold text-amber-600">{onHoldCount}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-mine-blue-800" />
              Customer Credit List
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search customers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-48"
                />
              </div>
              <Select
                options={creditStatusOptions}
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
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="text-right">Credit Limit</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead>Utilization</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((customer) => {
                const available = (customer.creditLimit || 0) - (customer.balance || 0);
                const utilization = customer.creditLimit > 0
                  ? Math.round((customer.balance / customer.creditLimit) * 100)
                  : 0;
                const utilColor = utilization > 90 ? 'bg-red-500' : utilization > 70 ? 'bg-yellow-500' : 'bg-green-500';

                return (
                  <TableRow key={customer.id}>
                    <TableCell className="font-mono text-xs">{customer.code}</TableCell>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      ${(customer.balance || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      ${(customer.creditLimit || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      <span className={available < 0 ? 'text-red-600' : 'text-green-600'}>
                        ${available.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[100px]">
                          <div
                            className={`h-full rounded-full ${utilColor}`}
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono text-slate-500">{utilization}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${creditStatusColors[customer.creditStatus] || 'bg-slate-100 text-slate-800'}`}>
                        {customer.creditStatus || 'Good'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant={customer.creditStatus === 'On Hold' ? 'secondary' : 'destructive'}
                        size="sm"
                        onClick={() => handleToggleHold(customer)}
                      >
                        {customer.creditStatus === 'On Hold' ? (
                          <><CheckCircle className="h-3 w-3 mr-1" /> Remove Hold</>
                        ) : (
                          <><XCircle className="h-3 w-3 mr-1" /> Place On Hold</>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {data.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-slate-400 py-8">No customers with credit limits found</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
