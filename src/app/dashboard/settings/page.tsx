'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Loader } from '@/components/ui/loader';
import { useSession } from 'next-auth/react';
import {
  Settings, Building2, Globe, Bell, Shield, Users, Save,
  CheckCircle, RefreshCw, Database, HardDrive, Mail, Phone, MapPin,
  CreditCard, Percent, UserX, UserCheck,
} from 'lucide-react';

export default function SettingsPage() {
  const { data: session } = useSession();
  const user = session?.user as any;
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState<'company' | 'system' | 'users'>('company');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Company settings
  const [company, setCompany] = useState({
    companyName: '', companyEmail: '', companyPhone: '', companyAddress: '',
    companyCity: '', companyCountry: '', taxId: '', vatRate: '15',
    currency: 'USD', dateFormat: 'MM/DD/YYYY', timezone: 'UTC',
  });

  // System settings
  const [system, setSystem] = useState({
    smtpHost: '', smtpPort: '587', smtpUser: '', smtpPass: '',
    lowStockThreshold: '10', sessionTimeout: '30', backupEnabled: 'false',
    backupFrequency: 'daily', notificationsEnabled: 'true',
  });

  // Users list
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);

  useEffect(() => {
    loadSettings();
    if (isAdmin) loadUsers();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    const res = await fetch('/api/settings');
    const data = await res.json();
    if (!data.error) {
      setCompany((prev) => ({
        ...prev,
        companyName: data.companyName || '',
        companyEmail: data.companyEmail || '',
        companyPhone: data.companyPhone || '',
        companyAddress: data.companyAddress || '',
        companyCity: data.companyCity || '',
        companyCountry: data.companyCountry || '',
        taxId: data.taxId || '',
        vatRate: data.vatRate || '15',
        currency: data.currency || 'USD',
        dateFormat: data.dateFormat || 'MM/DD/YYYY',
        timezone: data.timezone || 'UTC',
      }));
      setSystem((prev) => ({
        ...prev,
        smtpHost: data.smtpHost || '',
        smtpPort: data.smtpPort || '587',
        smtpUser: data.smtpUser || '',
        smtpPass: data.smtpPass || '',
        lowStockThreshold: data.lowStockThreshold || '10',
        sessionTimeout: data.sessionTimeout || '30',
        backupEnabled: data.backupEnabled || 'false',
        backupFrequency: data.backupFrequency || 'daily',
        notificationsEnabled: data.notificationsEnabled || 'true',
      }));
    }
    setLoading(false);
  };

  const loadUsers = async () => {
    setUsersLoading(true);
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: true }),
    });
    const data = await res.json();
    setUsers(data.users || []);
    setUsersLoading(false);
  };

  const handleSaveCompany = async () => {
    setSaving(true);
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(company),
    });
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSaveSystem = async () => {
    setSaving(true);
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(system),
    });
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleUpdateUser = async (userId: string, field: string, value: any) => {
    setUpdatingUser(userId);
    await fetch(`/api/auth/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    });
    loadUsers();
    setUpdatingUser(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
          <p className="text-slate-500 mt-1">System configuration and administration</p>
        </div>
        <div className="flex bg-slate-100 rounded-xl p-1">
          {[
            { id: 'company' as const, label: 'Company', icon: Building2 },
            { id: 'system' as const, label: 'System', icon: Settings },
            { id: 'users' as const, label: 'Users', icon: Users, adminOnly: true },
          ].filter((t) => !t.adminOnly || isAdmin).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                tab === t.id ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Company Settings */}
      {tab === 'company' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Building2 className="h-5 w-5 text-mine-blue-800" />
                Company Information
              </CardTitle>
              <CardDescription>Business details used for invoicing and reports</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Company Name" value={company.companyName} onChange={(e) => setCompany({ ...company, companyName: e.target.value })} placeholder="Mineazy Mining Solutions" />
                <Input label="Company Email" type="email" value={company.companyEmail} onChange={(e) => setCompany({ ...company, companyEmail: e.target.value })} placeholder="info@mineazy.com" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative"><Phone className="absolute left-3 top-[38px] h-4 w-4 text-slate-400" /><Input label="Phone" value={company.companyPhone} onChange={(e) => setCompany({ ...company, companyPhone: e.target.value })} placeholder="+263..." className="pl-9" /></div>
                <Input label="Tax ID / VAT Number" value={company.taxId} onChange={(e) => setCompany({ ...company, taxId: e.target.value })} placeholder="VAT registration number" />
              </div>
              <div className="relative"><MapPin className="absolute left-3 top-[38px] h-4 w-4 text-slate-400" /><Input label="Address" value={company.companyAddress} onChange={(e) => setCompany({ ...company, companyAddress: e.target.value })} placeholder="Street address" className="pl-9" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="City" value={company.companyCity} onChange={(e) => setCompany({ ...company, companyCity: e.target.value })} />
                <Input label="Country" value={company.companyCountry} onChange={(e) => setCompany({ ...company, companyCountry: e.target.value })} />
              </div>
              <Button onClick={handleSaveCompany} loading={saving}>
                <Save className="h-4 w-4 mr-2" /> Save Company Settings
              </Button>
              {saved && <span className="text-sm text-green-600 flex items-center gap-1 ml-3"><CheckCircle className="h-4 w-4" /> Saved</span>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Globe className="h-5 w-5 text-mine-blue-800" />
                Localization
              </CardTitle>
              <CardDescription>Regional preferences and formats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Select
                  label="Default Currency"
                  options={[
                    { value: 'USD', label: 'USD - US Dollar' },
                    { value: 'EUR', label: 'EUR - Euro' },
                    { value: 'GBP', label: 'GBP - British Pound' },
                    { value: 'ZAR', label: 'ZAR - South African Rand' },
                    { value: 'ZWL', label: 'ZWL - Zimbabwe Dollar' },
                  ]}
                  value={company.currency}
                  onChange={(e) => setCompany({ ...company, currency: e.target.value })}
                />
                <Select
                  label="Date Format"
                  options={[
                    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
                  ]}
                  value={company.dateFormat}
                  onChange={(e) => setCompany({ ...company, dateFormat: e.target.value })}
                />
                <Select
                  label="Timezone"
                  options={[
                    { value: 'UTC', label: 'UTC' },
                    { value: 'Africa/Harare', label: 'Africa/Harare (CAT)' },
                    { value: 'Africa/Johannesburg', label: 'Africa/Johannesburg (SAST)' },
                    { value: 'Europe/London', label: 'Europe/London' },
                    { value: 'America/New_York', label: 'America/New York' },
                  ]}
                  value={company.timezone}
                  onChange={(e) => setCompany({ ...company, timezone: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="relative"><Percent className="absolute left-3 top-[38px] h-4 w-4 text-slate-400" /><Input label="Default VAT Rate (%)" type="number" value={company.vatRate} onChange={(e) => setCompany({ ...company, vatRate: e.target.value })} className="pl-9" /></div>
              </div>
              <Button onClick={handleSaveCompany} loading={saving}>
                <Save className="h-4 w-4 mr-2" /> Save Localization
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* System Settings */}
      {tab === 'system' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mail className="h-5 w-5 text-mine-blue-800" />
                Email / SMTP Configuration
              </CardTitle>
              <CardDescription>Outgoing mail server for system notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="SMTP Host" value={system.smtpHost} onChange={(e) => setSystem({ ...system, smtpHost: e.target.value })} placeholder="smtp.gmail.com" />
                <Input label="SMTP Port" value={system.smtpPort} onChange={(e) => setSystem({ ...system, smtpPort: e.target.value })} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="SMTP Username" value={system.smtpUser} onChange={(e) => setSystem({ ...system, smtpUser: e.target.value })} />
                <Input label="SMTP Password" type="password" value={system.smtpPass} onChange={(e) => setSystem({ ...system, smtpPass: e.target.value })} />
              </div>
              <Button onClick={handleSaveSystem} loading={saving}>
                <Save className="h-4 w-4 mr-2" /> Save SMTP Settings
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Database className="h-5 w-5 text-mine-blue-800" />
                System Preferences
              </CardTitle>
              <CardDescription>General system behavior and limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="Low Stock Threshold" type="number" value={system.lowStockThreshold} onChange={(e) => setSystem({ ...system, lowStockThreshold: e.target.value })} />
                <Input label="Session Timeout (minutes)" type="number" value={system.sessionTimeout} onChange={(e) => setSystem({ ...system, sessionTimeout: e.target.value })} />
                <Select
                  label="Notifications"
                  options={[
                    { value: 'true', label: 'Enabled' },
                    { value: 'false', label: 'Disabled' },
                  ]}
                  value={system.notificationsEnabled}
                  onChange={(e) => setSystem({ ...system, notificationsEnabled: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Automated Backup"
                  options={[
                    { value: 'false', label: 'Disabled' },
                    { value: 'true', label: 'Enabled' },
                  ]}
                  value={system.backupEnabled}
                  onChange={(e) => setSystem({ ...system, backupEnabled: e.target.value })}
                />
                <Select
                  label="Backup Frequency"
                  options={[
                    { value: 'hourly', label: 'Hourly' },
                    { value: 'daily', label: 'Daily' },
                    { value: 'weekly', label: 'Weekly' },
                    { value: 'monthly', label: 'Monthly' },
                  ]}
                  value={system.backupFrequency}
                  onChange={(e) => setSystem({ ...system, backupFrequency: e.target.value })}
                />
              </div>
              <Button onClick={handleSaveSystem} loading={saving}>
                <Save className="h-4 w-4 mr-2" /> Save Preferences
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* User Management */}
      {tab === 'users' && isAdmin && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="h-5 w-5 text-mine-blue-800" />
                User Management
              </CardTitle>
              <CardDescription>Manage system users, roles, and access</CardDescription>
            </div>
            <Button size="sm" onClick={loadUsers} variant="secondary">
              <RefreshCw className="h-4 w-4 mr-1" /> Refresh
            </Button>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex justify-center py-8"><Loader /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200">
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Name</th>
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Email</th>
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Role</th>
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Department</th>
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Status</th>
                      <th className="text-left py-3 px-3 text-xs font-mono uppercase text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-3 font-medium">{u.name || '-'}</td>
                        <td className="py-3 px-3 text-slate-500">{u.email}</td>
                        <td className="py-3 px-3">
                          <Select
                            options={[
                              { value: 'admin', label: 'Admin' },
                              { value: 'accountant', label: 'Accountant' },
                              { value: 'manager', label: 'Manager' },
                              { value: 'user', label: 'User' },
                            ]}
                            value={u.role}
                            onChange={(e) => handleUpdateUser(u.id, 'role', e.target.value)}
                          />
                        </td>
                        <td className="py-3 px-3 text-slate-500">{u.department || '-'}</td>
                        <td className="py-3 px-3">
                          <Badge variant={u.isActive ? 'success' : 'destructive'}>
                            {u.isActive ? 'Active' : 'Disabled'}
                          </Badge>
                        </td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleUpdateUser(u.id, 'isActive', !u.isActive)}
                            className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'text-red-500 hover:bg-red-50' : 'text-green-500 hover:bg-green-50'}`}
                            title={u.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {u.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.length === 0 && <p className="text-center py-8 text-slate-400">No users found</p>}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
