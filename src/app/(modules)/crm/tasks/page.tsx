'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
import { Loader } from '@/components/ui/loader';
import {
  CheckSquare, Plus, Search, Edit2, Trash2, AlertCircle,
} from 'lucide-react';

interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: string;
  assignedToUserId: string;
  assignedToUser?: { id: string; name: string } | null;
  customerId: string | null;
  customer?: { id: string; name: string } | null;
  leadId: string | null;
  lead?: { id: string; companyName: string } | null;
  opportunityId: string | null;
  createdBy?: { id: string; name: string } | null;
}

interface User {
  id: string;
  name: string;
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

const statusOptions = [
  { value: 'Pending', label: 'Pending' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const statusColors: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Cancelled: 'bg-gray-100 text-gray-800',
};

const emptyForm = {
  title: '',
  description: '',
  dueDate: '',
  assignedToUserId: '',
  customerId: '',
  leadId: '',
  opportunityId: '',
};

export default function TasksPage() {
  const [data, setData] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [users, setUsers] = useState<User[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/crm/tasks?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch tasks', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [uRes, cRes, lRes, oRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/crm/customers'),
        fetch('/api/crm/leads'),
        fetch('/api/crm/opportunities'),
      ]);
      if (uRes.ok) { const j = await uRes.json(); setUsers(j.items || j || []); }
      if (cRes.ok) { const j = await cRes.json(); setCustomers(j.items || []); }
      if (lRes.ok) { const j = await lRes.json(); setLeads(j.items || []); }
      if (oRes.ok) { const j = await oRes.json(); setOpportunities(j.items || []); }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchData(); }, [search]);
  useEffect(() => { fetchDropdowns(); }, []);

  const openCreate = () => {
    setEditingTask(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assignedToUserId: task.assignedToUserId || '',
      customerId: task.customerId || '',
      leadId: task.leadId || '',
      opportunityId: task.opportunityId || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      let res;
      if (editingTask) {
        res = await fetch(`/api/crm/tasks/${editingTask.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      } else {
        res = await fetch('/api/crm/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save task');
        return;
      }
      setDialogOpen(false);
      setEditingTask(null);
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      const res = await fetch(`/api/crm/tasks/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Delete failed' }));
        alert(err.error || 'Failed to delete task');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/crm/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Update failed' }));
        alert(err.error || 'Failed to update status');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const today = new Date().toISOString().split('T')[0];
  const isOverdue = (task: Task) => task.dueDate && task.dueDate < today && task.status !== 'Completed' && task.status !== 'Cancelled';
  const isCompletedToday = (task: Task) => task.status === 'Completed' && task.dueDate === today;

  const totalTasks = data.length;
  const pendingTasks = data.filter(t => t.status === 'Pending').length;
  const overdueTasks = data.filter(isOverdue).length;
  const completedToday = data.filter(isCompletedToday).length;

  if (loading) return <div className="p-6"><Loader /></div>;

  const renderTable = (tasks: Task[]) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Related To</TableHead>
          <TableHead>Assigned To</TableHead>
          <TableHead>Due Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {tasks.map((task) => (
          <TableRow key={task.id} className={isOverdue(task) ? 'bg-red-50' : ''}>
            <TableCell>
              <div>
                <p className="font-medium">{task.title}</p>
                {task.description && <p className="text-xs text-slate-400 truncate max-w-[200px]">{task.description}</p>}
              </div>
            </TableCell>
            <TableCell className="text-xs text-slate-600">
              {task.customer?.name || task.lead?.companyName || '—'}
            </TableCell>
            <TableCell className="text-xs text-slate-600">
              {task.assignedToUser?.name || 'Unassigned'}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1">
                {isOverdue(task) && <AlertCircle className="h-3 w-3 text-red-500" />}
                <span className={`text-xs ${isOverdue(task) ? 'text-red-600 font-medium' : 'text-slate-600'}`}>
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <Select
                options={statusOptions}
                value={task.status}
                onChange={(e) => handleStatusChange(task.id, e.target.value)}
                className="text-xs h-8 w-28"
              />
            </TableCell>
            <TableCell className="text-right">
              <div className="flex items-center justify-end gap-1">
                <button onClick={() => openEdit(task)} className="p-1.5 hover:bg-slate-100 rounded">
                  <Edit2 className="h-4 w-4 text-slate-400" />
                </button>
                <button onClick={() => handleDelete(task.id)} className="p-1.5 hover:bg-red-50 rounded">
                  <Trash2 className="h-4 w-4 text-red-400" />
                </button>
              </div>
            </TableCell>
          </TableRow>
        ))}
        {tasks.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-center text-slate-400 py-8">No tasks found</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tasks</h2>
          <p className="text-slate-500 mt-1">Manage your tasks and to-dos</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add Task
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Total Tasks</p>
            <p className="text-xl font-bold text-slate-900">{totalTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="text-xl font-bold text-yellow-600">{pendingTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Overdue</p>
            <p className="text-xl font-bold text-red-600">{overdueTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-slate-500">Completed Today</p>
            <p className="text-xl font-bold text-green-600">{completedToday}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-mine-blue-800" />
              Task List
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-64"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs
            tabs={[
              {
                id: 'all',
                label: 'All Tasks',
                content: renderTable(data),
              },
              {
                id: 'my',
                label: 'My Tasks',
                content: renderTable(data.filter(t => (t as any)._isMine)),
              },
              {
                id: 'overdue',
                label: 'Overdue',
                content: renderTable(data.filter(isOverdue)),
              },
            ]}
          />
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onClose={() => { setDialogOpen(false); setEditingTask(null); }} title={editingTask ? 'Edit Task' : 'Add Task'} size="lg">
        <div className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Follow up with client" required />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Task details..." />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
            <Select
              label="Assigned To"
              options={[{ value: '', label: 'Unassigned' }, ...users.map(u => ({ value: u.id, label: u.name }))]}
              value={form.assignedToUserId}
              onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })}
            />
          </div>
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
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => { setDialogOpen(false); setEditingTask(null); }}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>{editingTask ? 'Update' : 'Create'}</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
