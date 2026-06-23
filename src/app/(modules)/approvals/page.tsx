'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { Dialog, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader } from '@/components/ui/loader';
import {
  ClipboardCheck,
  Clock,
  CheckCircle,
  XCircle,
  ArrowDownCircle,
  AlertTriangle,
  Search,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  History,
  Code2,
  ShieldCheck,
  Zap,
  Users,
} from 'lucide-react';

interface ApprovalAction {
  id: string;
  requestId: string;
  stepNumber: number;
  approverId: string;
  approverName: string;
  action: string;
  comments: string;
  actionDate: string;
}

interface ApprovalRequest {
  id: string;
  requestNumber: string;
  module: string;
  recordId: string;
  action: string;
  title: string;
  payload: any;
  status: string;
  requestedBy: string;
  requestorName: string;
  currentStep: number;
  totalSteps: number;
  requestedAt: string;
  approvedAt: string | null;
  rejectedAt: string | null;
  completedBy: string | null;
  actions: ApprovalAction[];
}

interface ApprovalStep {
  id?: string;
  stepNumber: number;
  approverRole: string;
  approverUserId: string;
}

interface ApprovalCondition {
  id?: string;
  fieldName: string;
  operator: string;
  value: string;
}

interface ApprovalRule {
  id: string;
  name: string;
  module: string;
  action: string;
  description: string;
  isActive: boolean;
  priority: number;
  steps: ApprovalStep[];
  conditions: ApprovalCondition[];
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

interface DashboardSummary {
  pending: number;
  approvedToday: number;
  rejectedToday: number;
  avgApprovalTimeMinutes: number;
}

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Rejected' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const moduleOptions = [
  { value: '', label: 'All Modules' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'financial', label: 'Financial' },
  { value: 'crm', label: 'CRM' },
  { value: 'fleet', label: 'Fleet' },
  { value: 'pos', label: 'POS' },
];

const statusColors: Record<string, string> = {
  Pending: 'bg-yellow-100 text-yellow-800',
  Approved: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
  Cancelled: 'bg-slate-100 text-slate-600',
};

const statusVariant: Record<string, 'default' | 'success' | 'destructive' | 'warning' | 'secondary'> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'destructive',
  Cancelled: 'secondary',
};

const actionStatusIcon = (action: string) => {
  switch (action) {
    case 'approved':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'rejected':
      return <XCircle className="h-4 w-4 text-red-500" />;
    case 'returned':
      return <ArrowDownCircle className="h-4 w-4 text-amber-500" />;
    default:
      return <Clock className="h-4 w-4 text-slate-300" />;
  }
};

const roleOptions = [
  { value: '', label: 'Select role...' },
  { value: 'admin', label: 'Admin' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'manager', label: 'Manager' },
  { value: 'user', label: 'User' },
];

const operatorOptions = [
  { value: 'greater_than', label: 'Greater Than (>)' },
  { value: 'less_than', label: 'Less Than (<)' },
  { value: 'equals', label: 'Equals (=)' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_equals', label: 'Not Equals (!=)' },
];

export default function ApprovalsPage() {
  // dashboard state
  const [requests, setRequests] = useState<ApprovalRequest[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({ pending: 0, approvedToday: 0, rejectedToday: 0, avgApprovalTimeMinutes: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // action state
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'return' | null>(null);
  const [actionComments, setActionComments] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // rules state
  const [rules, setRules] = useState<ApprovalRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [ruleDialogOpen, setRuleDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<ApprovalRule | null>(null);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    module: '',
    action: '',
    description: '',
    isActive: true,
    priority: 1,
    steps: [{ stepNumber: 1, approverRole: '', approverUserId: '' }] as ApprovalStep[],
    conditions: [] as ApprovalCondition[],
  });
  const [ruleSaving, setRuleSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // --- fetch functions ---

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      if (moduleFilter) params.set('module', moduleFilter);
      const res = await fetch(`/api/approvals?${params}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setRequests(json.items || []);
      setSummary(json.summary || { pending: 0, approvedToday: 0, rejectedToday: 0, avgApprovalTimeMinutes: 0 });
    } catch (e) {
      console.error('Failed to fetch approvals', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchRules = async () => {
    try {
      setRulesLoading(true);
      const res = await fetch('/api/approval-rules');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setRules(json);
    } catch (e) {
      console.error('Failed to fetch rules', e);
    } finally {
      setRulesLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/auth/users');
      if (res.ok) {
        const json = await res.json();
        setUsers(json);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => { fetchRequests(); }, [search, statusFilter, moduleFilter]);
  useEffect(() => { fetchRules(); fetchUsers(); }, []);

  // --- action handlers ---

  const handleAction = async (requestId: string, type: 'approve' | 'reject' | 'return') => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/approvals/${requestId}/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments: actionComments }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Action failed' }));
        alert(err.error || 'Action failed');
        return;
      }
      setActioningId(null);
      setActionType(null);
      setActionComments('');
      fetchRequests();
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to cancel this request?')) return;
    try {
      const res = await fetch(`/api/approvals/${requestId}/cancel`, { method: 'POST' });
      if (res.ok) fetchRequests();
      else alert('Failed to cancel');
    } catch {
      alert('Network error');
    }
  };

  // --- rule handlers ---

  const openNewRule = () => {
    setEditingRule(null);
    setRuleForm({
      name: '',
      module: '',
      action: '',
      description: '',
      isActive: true,
      priority: 1,
      steps: [{ stepNumber: 1, approverRole: '', approverUserId: '' }],
      conditions: [],
    });
    setRuleDialogOpen(true);
  };

  const openEditRule = (rule: ApprovalRule) => {
    setEditingRule(rule);
    setRuleForm({
      name: rule.name,
      module: rule.module,
      action: rule.action,
      description: rule.description || '',
      isActive: rule.isActive,
      priority: rule.priority,
      steps: rule.steps.length ? rule.steps.map(s => ({ stepNumber: s.stepNumber, approverRole: s.approverRole || '', approverUserId: s.approverUserId || '' })) : [{ stepNumber: 1, approverRole: '', approverUserId: '' }],
      conditions: rule.conditions.length ? rule.conditions.map(c => ({ fieldName: c.fieldName, operator: c.operator, value: c.value })) : [],
    });
    setRuleDialogOpen(true);
  };

  const saveRule = async () => {
    if (!ruleForm.name || !ruleForm.module || !ruleForm.action) {
      alert('Name, Module, and Action are required');
      return;
    }
    try {
      setRuleSaving(true);
      const url = editingRule ? `/api/approval-rules/${editingRule.id}` : '/api/approval-rules';
      const method = editingRule ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ruleForm),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Save failed' }));
        alert(err.error || 'Failed to save rule');
        return;
      }
      setRuleDialogOpen(false);
      fetchRules();
    } catch {
      alert('Network error');
    } finally {
      setRuleSaving(false);
    }
  };

  const deleteRule = async (rule: ApprovalRule) => {
    if (!confirm(`Delete rule "${rule.name}"?`)) return;
    try {
      const res = await fetch(`/api/approval-rules/${rule.id}`, { method: 'DELETE' });
      if (res.ok) fetchRules();
      else alert('Failed to delete');
    } catch {
      alert('Network error');
    }
  };

  const handleSeedRules = async () => {
    if (!confirm('Seed the following default approval rules?\n\n- Inventory > Create Purchase Order (amount > 1000)\n- Inventory > Create Purchase Order (amount > 5000)\n- CRM > Increase Credit Limit (newLimit > 10000)\n- Financial > Post Journal Entry (amount > 5000)')) return;
    try {
      setSeeding(true);
      const seedRules = [
        {
          name: 'Purchase Order (Medium)',
          module: 'inventory',
          action: 'create_purchase_order',
          description: 'Approval for POs above $1,000',
          isActive: true,
          priority: 1,
          steps: [
            { stepNumber: 1, approverRole: 'manager', approverUserId: '' },
            { stepNumber: 2, approverRole: 'director', approverUserId: '' },
          ],
          conditions: [{ fieldName: 'amount', operator: 'greater_than', value: '1000' }],
        },
        {
          name: 'Purchase Order (Large)',
          module: 'inventory',
          action: 'create_purchase_order',
          description: 'Approval for POs above $5,000',
          isActive: true,
          priority: 2,
          steps: [
            { stepNumber: 1, approverRole: 'manager', approverUserId: '' },
            { stepNumber: 2, approverRole: 'finance', approverUserId: '' },
            { stepNumber: 3, approverRole: 'director', approverUserId: '' },
          ],
          conditions: [{ fieldName: 'amount', operator: 'greater_than', value: '5000' }],
        },
        {
          name: 'Credit Limit Increase',
          module: 'crm',
          action: 'increase_credit_limit',
          description: 'Approval for credit limit increases above $10,000',
          isActive: true,
          priority: 1,
          steps: [
            { stepNumber: 1, approverRole: 'manager', approverUserId: '' },
            { stepNumber: 2, approverRole: 'finance', approverUserId: '' },
          ],
          conditions: [{ fieldName: 'newLimit', operator: 'greater_than', value: '10000' }],
        },
        {
          name: 'Journal Entry Approval',
          module: 'financial',
          action: 'post_journal_entry',
          description: 'Approval for journal entries above $5,000',
          isActive: true,
          priority: 1,
          steps: [
            { stepNumber: 1, approverRole: 'manager', approverUserId: '' },
          ],
          conditions: [{ fieldName: 'amount', operator: 'greater_than', value: '5000' }],
        },
      ];
      for (const rule of seedRules) {
        const res = await fetch('/api/approval-rules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(rule),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Seed failed' }));
          alert(`Failed to seed ${rule.name}: ${err.error}`);
          return;
        }
      }
      fetchRules();
    } catch {
      alert('Network error');
    } finally {
      setSeeding(false);
    }
  };

  const addStep = () => {
    setRuleForm(prev => ({
      ...prev,
      steps: [...prev.steps, { stepNumber: prev.steps.length + 1, approverRole: '', approverUserId: '' }],
    }));
  };

  const removeStep = (idx: number) => {
    setRuleForm(prev => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stepNumber: i + 1 })),
    }));
  };

  const addCondition = () => {
    setRuleForm(prev => ({
      ...prev,
      conditions: [...prev.conditions, { fieldName: '', operator: 'greater_than', value: '' }],
    }));
  };

  const removeCondition = (idx: number) => {
    setRuleForm(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== idx),
    }));
  };

  const userOptions = [
    { value: '', label: 'Any user...' },
    ...users.map(u => ({ value: u.id, label: `${u.name} (${u.role})` })),
  ];

  // --- render ---

  const renderActions = (req: ApprovalRequest) => {
    if (actioningId === req.id) {
      return (
        <div className="space-y-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
          <p className="text-sm font-medium text-slate-700">
            {actionType === 'approve' ? 'Approve this request' : actionType === 'reject' ? 'Reject this request' : 'Return to previous step'}
          </p>
          <div>
            <textarea
              className="w-full h-20 text-sm border border-slate-200 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-mine-blue-500"
              placeholder="Add comments (optional)..."
              value={actionComments}
              onChange={(e) => setActionComments(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" loading={actionLoading} onClick={() => handleAction(req.id, actionType!)}>
              Confirm
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setActioningId(null); setActionType(null); setActionComments(''); }}>
              Cancel
            </Button>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderApprovalTimeline = (req: ApprovalRequest) => {
    const steps = Array.from({ length: req.totalSteps }, (_, i) => i + 1);
    return (
      <div className="space-y-0">
        {steps.map((step) => {
          const action = req.actions.find(a => a.stepNumber === step);
          const isPendingCurrent = !action && step === req.currentStep && req.status === 'Pending';
          const isPendingFuture = !action && step > req.currentStep;
          return (
            <div key={step} className="flex gap-3 items-start relative">
              <div className="flex flex-col items-center">
                {action ? (
                  action.action === 'approved' ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : action.action === 'rejected' ? (
                    <XCircle className="h-5 w-5 text-red-500" />
                  ) : (
                    <ArrowDownCircle className="h-5 w-5 text-amber-500" />
                  )
                ) : isPendingCurrent ? (
                  <Clock className="h-5 w-5 text-yellow-500 animate-pulse" />
                ) : (
                  <Clock className="h-5 w-5 text-slate-200" />
                )}
                {step < req.totalSteps && <div className="w-0.5 h-6 bg-slate-200" />}
              </div>
              <div className="pb-4">
                <p className="text-sm font-medium text-slate-700">
                  Step {step} of {req.totalSteps}
                  {action?.approverName && <span className="text-slate-400 font-normal"> - {action.approverName}</span>}
                </p>
                {action?.comments && (
                  <p className="text-xs text-slate-500 mt-0.5">{action.comments}</p>
                )}
                {isPendingCurrent && (
                  <p className="text-xs text-yellow-600 mt-0.5 font-medium">Awaiting action</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const dashboardContent = (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-amber-600" />
              <p className="text-sm text-slate-500">Pending Requests</p>
            </div>
            <p className="text-xl font-bold text-amber-600">{summary.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Approved Today</p>
            </div>
            <p className="text-xl font-bold text-green-600">{summary.approvedToday}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-slate-500">Rejected Today</p>
            </div>
            <p className="text-xl font-bold text-red-600">{summary.rejectedToday}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Average Approval Time</p>
            </div>
            <p className="text-xl font-bold text-mine-blue-800">
              {summary.avgApprovalTimeMinutes >= 1440
                ? `${Math.round(summary.avgApprovalTimeMinutes / 1440)}d`
                : summary.avgApprovalTimeMinutes >= 60
                  ? `${Math.round(summary.avgApprovalTimeMinutes / 60)}h`
                  : `${summary.avgApprovalTimeMinutes}m`}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-mine-blue-800" />
              Approval Requests
            </CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search request #..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-mine-blue-500 w-44"
                />
              </div>
              <Select options={moduleOptions} value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="w-32" />
              <Select options={statusOptions} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-32" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12"><Loader /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Request#</TableHead>
                  <TableHead>Module</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Requested By</TableHead>
                  <TableHead>Step</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((req) => (
                  <>
                    <TableRow
                      key={req.id}
                      className="cursor-pointer"
                      onClick={() => setExpandedId(expandedId === req.id ? null : req.id)}
                    >
                      <TableCell>
                        {expandedId === req.id ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium">{req.requestNumber}</TableCell>
                      <TableCell>
                        <Badge variant="default">{req.module}</Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono">{req.action}</TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate">{req.title}</TableCell>
                      <TableCell className="text-xs">{req.requestorName || req.requestedBy}</TableCell>
                      <TableCell className="font-mono text-xs">{req.currentStep}/{req.totalSteps}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[req.status] || 'default'}>
                          {req.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {new Date(req.requestedAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                    {expandedId === req.id && (
                      <TableRow key={`${req.id}-detail`}>
                        <TableCell colSpan={9} className="bg-slate-50">
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-3">
                            <div>
                              <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
                                <History className="h-3 w-3" /> Approval Timeline
                              </p>
                              {renderApprovalTimeline(req)}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
                                <Code2 className="h-3 w-3" /> Request Payload
                              </p>
                              <pre className="text-xs bg-slate-100 rounded-lg p-3 max-h-48 overflow-auto font-mono">
                                {req.payload ? JSON.stringify(req.payload, null, 2) : 'No payload'}
                              </pre>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
                                <Zap className="h-3 w-3" /> Actions
                              </p>
                              {renderActions(req)}
                              {actioningId !== req.id && (
                                <div className="space-y-2">
                                  {req.status === 'Pending' && (
                                    <>
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        className="w-full"
                                        onClick={(e) => { e.stopPropagation(); setActioningId(req.id); setActionType('approve'); }}
                                      >
                                        <CheckCircle className="h-3 w-3 mr-1" /> Approve
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        className="w-full"
                                        onClick={(e) => { e.stopPropagation(); setActioningId(req.id); setActionType('reject'); }}
                                      >
                                        <XCircle className="h-3 w-3 mr-1" /> Reject
                                      </Button>
                                      {req.currentStep > 1 && (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          className="w-full"
                                          onClick={(e) => { e.stopPropagation(); setActioningId(req.id); setActionType('return'); }}
                                        >
                                          <RotateCcw className="h-3 w-3 mr-1" /> Return to Step {req.currentStep - 1}
                                        </Button>
                                      )}
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="w-full text-slate-400"
                                        onClick={(e) => { e.stopPropagation(); handleCancelRequest(req.id); }}
                                      >
                                        <Trash2 className="h-3 w-3 mr-1" /> Cancel Request
                                      </Button>
                                    </>
                                  )}
                                  {req.status !== 'Pending' && (
                                    <p className="text-xs text-slate-400 italic">No actions available ({req.status})</p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
                {requests.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-slate-400 py-8">No approval requests found</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const rulesContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button onClick={openNewRule}>
            <Plus className="h-4 w-4 mr-1" /> New Rule
          </Button>
          <Button variant="outline" onClick={handleSeedRules} loading={seeding}>
            <Zap className="h-4 w-4 mr-1" /> Seed Default Rules
          </Button>
        </div>
      </div>

      {rulesLoading ? (
        <div className="py-12"><Loader /></div>
      ) : rules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ShieldCheck className="h-12 w-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No approval rules defined</p>
            <p className="text-sm text-slate-400 mt-1">Create a new rule or seed default rules to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule) => (
            <Card key={rule.id} className={!rule.isActive ? 'opacity-60' : ''}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      {rule.name}
                      {!rule.isActive && (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </CardTitle>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <Badge variant="default" className="mr-1">{rule.module}</Badge>
                      <span className="font-mono text-slate-400">{rule.action}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEditRule(rule)}
                    >
                      <Edit3 className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteRule(rule)}
                    >
                      <Trash2 className="h-3 w-3 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {rule.description && (
                  <p className="text-xs text-slate-500 mb-2">{rule.description}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400">Priority:</span>
                  <span className="font-mono font-semibold">{rule.priority}</span>
                  <span className="text-slate-300">|</span>
                  <span className="text-slate-400">Steps:</span>
                  <span className="font-semibold">{rule.steps.length}</span>
                  <span className="text-slate-300">|</span>
                  <span className="text-slate-400">Conditions:</span>
                  <span className="font-semibold">{rule.conditions.length}</span>
                </div>
                {rule.steps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {rule.steps.map((s, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px]">
                        {s.approverRole || 'any'}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={ruleDialogOpen} onClose={() => setRuleDialogOpen(false)} title={editingRule ? 'Edit Rule' : 'New Rule'} size="xl">
        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Name *" value={ruleForm.name} onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })} />
            <Input label="Module *" value={ruleForm.module} onChange={(e) => setRuleForm({ ...ruleForm, module: e.target.value })} placeholder="inventory, financial, crm..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Action *" value={ruleForm.action} onChange={(e) => setRuleForm({ ...ruleForm, action: e.target.value })} placeholder="create_purchase_order" />
            <Input label="Description" value={ruleForm.description} onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Priority" type="number" value={ruleForm.priority} onChange={(e) => setRuleForm({ ...ruleForm, priority: parseInt(e.target.value) || 1 })} />
            <div className="flex items-end pb-0.5">
              <Checkbox label="Is Active" checked={ruleForm.isActive} onChange={(e) => setRuleForm({ ...ruleForm, isActive: (e.target as HTMLInputElement).checked })} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                <Users className="h-4 w-4" /> Approval Steps
              </p>
              <Button size="sm" variant="outline" onClick={addStep}>
                <Plus className="h-3 w-3 mr-1" /> Add Step
              </Button>
            </div>
            <div className="space-y-2">
              {ruleForm.steps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                  <span className="text-xs font-mono font-semibold text-slate-500 w-16">Step #{step.stepNumber}</span>
                  <Select
                    options={roleOptions}
                    value={step.approverRole}
                    onChange={(e) => {
                      const newSteps = [...ruleForm.steps];
                      newSteps[idx].approverRole = e.target.value;
                      setRuleForm({ ...ruleForm, steps: newSteps });
                    }}
                    className="flex-1"
                    placeholder="Role"
                  />
                  <Select
                    options={userOptions}
                    value={step.approverUserId}
                    onChange={(e) => {
                      const newSteps = [...ruleForm.steps];
                      newSteps[idx].approverUserId = e.target.value;
                      setRuleForm({ ...ruleForm, steps: newSteps });
                    }}
                    className="flex-1"
                    placeholder="Specific user (optional)"
                  />
                  {ruleForm.steps.length > 1 && (
                    <Button size="sm" variant="ghost" onClick={() => removeStep(idx)}>
                      <Trash2 className="h-3 w-3 text-red-500" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold text-slate-700 flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" /> Conditions
              </p>
              <Button size="sm" variant="outline" onClick={addCondition}>
                <Plus className="h-3 w-3 mr-1" /> Add Condition
              </Button>
            </div>
            <div className="space-y-2">
              {ruleForm.conditions.length === 0 && (
                <p className="text-xs text-slate-400 italic">No conditions (rule always applies)</p>
              )}
              {ruleForm.conditions.map((cond, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                  <Input
                    placeholder="Field name"
                    value={cond.fieldName}
                    onChange={(e) => {
                      const newConds = [...ruleForm.conditions];
                      newConds[idx].fieldName = e.target.value;
                      setRuleForm({ ...ruleForm, conditions: newConds });
                    }}
                    className="flex-1"
                  />
                  <Select
                    options={operatorOptions}
                    value={cond.operator}
                    onChange={(e) => {
                      const newConds = [...ruleForm.conditions];
                      newConds[idx].operator = e.target.value;
                      setRuleForm({ ...ruleForm, conditions: newConds });
                    }}
                    className="w-40"
                  />
                  <Input
                    placeholder="Value"
                    value={cond.value}
                    onChange={(e) => {
                      const newConds = [...ruleForm.conditions];
                      newConds[idx].value = e.target.value;
                      setRuleForm({ ...ruleForm, conditions: newConds });
                    }}
                    className="flex-1"
                  />
                  <Button size="sm" variant="ghost" onClick={() => removeCondition(idx)}>
                    <Trash2 className="h-3 w-3 text-red-500" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setRuleDialogOpen(false)}>Cancel</Button>
          <Button loading={ruleSaving} onClick={saveRule}>{editingRule ? 'Update' : 'Create'} Rule</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );

  if (loading && requests.length === 0) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Approval Center</h2>
          <p className="text-slate-500 mt-1">Manage approval workflows and track requests</p>
        </div>
      </div>

      <Tabs
        tabs={[
          { id: 'dashboard', label: 'Dashboard', content: dashboardContent },
          { id: 'rules', label: 'Rules', content: rulesContent },
        ]}
      />
    </div>
  );
}
