'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Loader } from '@/components/ui/loader';
import {
  DollarSign,
} from 'lucide-react';

interface Opportunity {
  id: string;
  code: string;
  title: string;
  customerId: string;
  customer?: { id: string; name: string } | null;
  estimatedValue: number;
  probability: number;
  expectedCloseDate: string;
  stage: string;
}

const stages = ['New', 'Quoted', 'Negotiating', 'Awaiting Approval', 'Won', 'Lost'];

const stageBorderColors: Record<string, string> = {
  New: 'border-l-gray-400',
  Quoted: 'border-l-blue-500',
  Negotiating: 'border-l-yellow-500',
  'Awaiting Approval': 'border-l-orange-500',
  Won: 'border-l-green-500',
  Lost: 'border-l-red-500',
};

const stageHeaderColors: Record<string, string> = {
  New: 'bg-gray-50 border-gray-300',
  Quoted: 'bg-blue-50 border-blue-300',
  Negotiating: 'bg-yellow-50 border-yellow-300',
  'Awaiting Approval': 'bg-orange-50 border-orange-300',
  Won: 'bg-green-50 border-green-300',
  Lost: 'bg-red-50 border-red-300',
};

const stageDotColors: Record<string, string> = {
  New: 'bg-gray-400',
  Quoted: 'bg-blue-500',
  Negotiating: 'bg-yellow-500',
  'Awaiting Approval': 'bg-orange-500',
  Won: 'bg-green-500',
  Lost: 'bg-red-500',
};

export default function PipelinePage() {
  const [data, setData] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/opportunities');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData(json.items || []);
    } catch (e) {
      console.error('Failed to fetch opportunities', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleStageChange = async (oppId: string, newStage: string) => {
    try {
      const res = await fetch(`/api/crm/opportunities/${oppId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: newStage }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Update failed' }));
        alert(err.error || 'Failed to update stage');
        return;
      }
      fetchData();
    } catch (e) {
      alert('Network error. Please try again.');
    }
  };

  const pipelineValue = data.reduce((s, o) => s + (o.estimatedValue || 0), 0);
  const weightedValue = data.reduce((s, o) => s + ((o.estimatedValue || 0) * (o.probability || 0)) / 100, 0);

  if (loading) return <div className="p-6"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Pipeline</h2>
          <p className="text-slate-500 mt-1">Kanban view of your sales pipeline</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Pipeline Value</p>
              <p className="text-2xl font-bold text-mine-blue-800">${pipelineValue.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Weighted Value</p>
              <p className="text-2xl font-bold text-green-600">${weightedValue.toLocaleString()}</p>
            </div>
            <div className="flex-1 mx-8">
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                {stages.map((stage) => {
                  const stageValue = data.filter(o => o.stage === stage).reduce((s, o) => s + (o.estimatedValue || 0), 0);
                  const pct = pipelineValue > 0 ? (stageValue / pipelineValue) * 100 : 0;
                  const colors: Record<string, string> = {
                    New: 'bg-gray-400', Quoted: 'bg-blue-500', Negotiating: 'bg-yellow-500',
                    'Awaiting Approval': 'bg-orange-500', Won: 'bg-green-500', Lost: 'bg-red-500',
                  };
                  return (
                    <div
                      key={stage}
                      className={`h-full float-left ${colors[stage] || 'bg-slate-300'}`}
                      style={{ width: `${pct}%` }}
                      title={`${stage}: $${stageValue.toLocaleString()}`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Total Opportunities</p>
              <p className="text-2xl font-bold text-slate-900">{data.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {stages.map((stage) => {
          const items = data.filter(o => o.stage === stage);
          const stageValue = items.reduce((s, o) => s + (o.estimatedValue || 0), 0);
          return (
            <div key={stage} className="flex flex-col min-h-[300px]">
              <div className={`rounded-t-lg border-b-2 px-3 py-2 ${stageHeaderColors[stage] || 'bg-slate-50'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${stageDotColors[stage] || 'bg-slate-400'}`} />
                  <span className="font-semibold text-sm text-slate-800">{stage}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{items.length} deal{items.length !== 1 ? 's' : ''}</span>
                  <span className="font-mono">${stageValue.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex-1 bg-slate-50 rounded-b-lg p-2 space-y-2 overflow-y-auto max-h-[calc(100vh-400px)]">
                {items.map((opp) => (
                  <Card
                    key={opp.id}
                    className={`border-l-4 ${stageBorderColors[stage] || 'border-l-slate-300'} cursor-pointer hover:shadow-md transition-shadow`}
                  >
                    <CardContent className="p-3">
                      <p className="text-xs font-mono text-slate-400">{opp.code}</p>
                      <p className="font-medium text-sm text-slate-800 mb-1">{opp.title}</p>
                      <p className="text-xs text-slate-500 mb-2">{opp.customer?.name || 'No customer'}</p>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-sm font-semibold text-mine-blue-800">${(opp.estimatedValue || 0).toLocaleString()}</span>
                        <span className="text-xs text-slate-500">{opp.probability || 0}%</span>
                      </div>
                      <Select
                        options={stages.map(s => ({ value: s, label: s }))}
                        value={opp.stage}
                        onChange={(e) => handleStageChange(opp.id, e.target.value)}
                        className="text-xs h-7"
                      />
                    </CardContent>
                  </Card>
                ))}
                {items.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">No deals</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
