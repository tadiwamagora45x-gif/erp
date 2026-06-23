'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Loader } from '@/components/ui/loader';
import {
  Clock, Plus, Phone, Mail, Video, MessageCircle, MapPin, StickyNote,
} from 'lucide-react';

interface Activity {
  id: string;
  type: string;
  note: string;
  customerId: string | null;
  customer?: { id: string; name: string } | null;
  leadId: string | null;
  lead?: { id: string; companyName: string } | null;
  opportunityId: string | null;
  createdAt: string;
  createdBy?: { id: string; name: string } | null;
}

interface Customer {
  id: string;
  name: string;
}

interface Lead {
  id: string;
  companyName: string;
}

interface Opportunity {
  id: string;
  title: string;
}

const typeOptions = [
  { value: 'Call', label: 'Call' },
  { value: 'Email', label: 'Email' },
  { value: 'Meeting', label: 'Meeting' },
  { value: 'WhatsApp', label: 'WhatsApp' },
  { value: 'Visit', label: 'Visit' },
  { value: 'Note', label: 'Note' },
];

const typeIcons: Record<string, React.ReactNode> = {
  Call: <Phone className="h-4 w-4" />,
  Email: <Mail className="h-4 w-4" />,
  Meeting: <Video className="h-4 w-4" />,
  WhatsApp: <MessageCircle className="h-4 w-4" />,
  Visit: <MapPin className="h-4 w-4" />,
  Note: <StickyNote className="h-4 w-4" />,
};

const typeColors: Record<string, string> = {
  Call: 'bg-blue-100 text-blue-700',
  Email: 'bg-purple-100 text-purple-700',
  Meeting: 'bg-green-100 text-green-700',
  WhatsApp: 'bg-emerald-100 text-emerald-700',
  Visit: 'bg-orange-100 text-orange-700',
  Note: 'bg-gray-100 text-gray-700',
};

const emptyForm = {
  type: 'Note',
  customerId: '',
  leadId: '',
  opportunityId: '',
  note: '',
};

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

export default function ActivitiesPage() {
  const [data, setData] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [leadFilter, setLeadFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (typeFilter) params.set('type', typeFilter);
      if (customerFilter) params.set('customerId', customerFilter);
      if (leadFilter) params.set('leadId', leadFilter);
      const res = await fetch(`/api/crm/activities?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch activities', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [cRes, lRes, oRes] = await Promise.all([
        fetch('/api/crm/customers'),
        fetch('/api/crm/leads'),
        fetch('/api/crm/opportunities'),
      ]);
      if (cRes.ok) { const j = await cRes.json(); setCustomers(j.items || []); }
      if (lRes.ok) { const j = await lRes.json(); setLeads(j.items || []); }
      if (oRes.ok) { const j = await oRes.json(); setOpportunities(j.items || []); }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchData(); }, [typeFilter, customerFilter, leadFilter]);
  useEffect(() => { fetchDropdowns(); }, []);

  const openCreate = () => {
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      const res = await fetch('/api/crm/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to log activity');
        return;
      }
      setDialogOpen(false);
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Activities</h2>
          <p className="text-slate-500 mt-1">Timeline of all CRM activities</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Log Activity
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-mine-blue-800" />
              Activity Timeline
            </CardTitle>
            <div className="flex items-center gap-3">
              <Select
                options={[{ value: '', label: 'All Types' }, ...typeOptions]}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-32"
              />
              <Select
                options={[{ value: '', label: 'All Customers' }, ...customers.map(c => ({ value: c.id, label: c.name }))]}
                value={customerFilter}
                onChange={(e) => setCustomerFilter(e.target.value)}
                className="w-40"
              />
              <Select
                options={[{ value: '', label: 'All Leads' }, ...leads.map(l => ({ value: l.id, label: l.companyName }))]}
                value={leadFilter}
                onChange={(e) => setLeadFilter(e.target.value)}
                className="w-40"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {data.length === 0 ? (
            <p className="text-center text-slate-400 py-8">No activities recorded yet</p>
          ) : (
            <div className="relative pl-6 border-l-2 border-slate-200 space-y-6 ml-3">
              {data.map((activity) => (
                <div key={activity.id} className="relative">
                  <div className={`absolute -left-[31px] top-1 w-8 h-8 rounded-full flex items-center justify-center ${typeColors[activity.type]?.split(' ')[0] || 'bg-slate-100'} border-2 border-white`}>
                    {typeIcons[activity.type] || <StickyNote className="h-4 w-4" />}
                  </div>
                  <Card className="ml-2">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${typeColors[activity.type] || 'bg-gray-100 text-gray-700'}`}>
                              {typeIcons[activity.type]}
                              <span>{activity.type}</span>
                            </span>
                            {activity.customer && (
                              <span className="text-xs text-slate-500">• {activity.customer.name}</span>
                            )}
                            {activity.lead && (
                              <span className="text-xs text-slate-500">• {activity.lead.companyName}</span>
                            )}
                          </div>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">{activity.note}</p>
                        </div>
                        <div className="text-right ml-4 flex-shrink-0">
                          <p className="text-xs text-slate-400">{timeAgo(activity.createdAt)}</p>
                          {activity.createdBy && (
                            <p className="text-xs text-slate-400 mt-0.5">{activity.createdBy.name}</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Log Activity" size="lg">
        <div className="space-y-4">
          <Select label="Type" options={typeOptions} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
          <div className="grid grid-cols-3 gap-4">
            <Select
              label="Customer (Optional)"
              options={[{ value: '', label: 'None' }, ...customers.map(c => ({ value: c.id, label: c.name }))]}
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            />
            <Select
              label="Lead (Optional)"
              options={[{ value: '', label: 'None' }, ...leads.map(l => ({ value: l.id, label: l.companyName }))]}
              value={form.leadId}
              onChange={(e) => setForm({ ...form, leadId: e.target.value })}
            />
            <Select
              label="Opportunity (Optional)"
              options={[{ value: '', label: 'None' }, ...opportunities.map(o => ({ value: o.id, label: o.title }))]}
              value={form.opportunityId}
              onChange={(e) => setForm({ ...form, opportunityId: e.target.value })}
            />
          </div>
          <Input label="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="What happened?" required />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave}>Log Activity</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
