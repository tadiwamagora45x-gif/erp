'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader } from '@/components/ui/loader';
import {
  BarChart3, TrendingUp, Target, DollarSign, Trophy, Frown, Users,
} from 'lucide-react';

interface DashboardData {
  totalLeads: number;
  qualifiedLeads: number;
  conversionRate: number;
  pipelineValue: number;
  wonThisMonth: number;
  lostThisMonth: number;
  leadsBySource: { source: string; count: number }[];
  pipelineByStage: { stage: string; value: number; count: number }[];
  monthlyConversions: { month: string; won: number; lost: number }[];
  topSalespeople: { id: string; name: string; wonValue: number; wonCount: number }[];
}

const defaultData: DashboardData = {
  totalLeads: 0,
  qualifiedLeads: 0,
  conversionRate: 0,
  pipelineValue: 0,
  wonThisMonth: 0,
  lostThisMonth: 0,
  leadsBySource: [],
  pipelineByStage: [],
  monthlyConversions: [],
  topSalespeople: [],
};

const stageColors: Record<string, string> = {
  New: 'bg-gray-400', Quoted: 'bg-blue-500', Negotiating: 'bg-yellow-500',
  'Awaiting Approval': 'bg-orange-500', Won: 'bg-green-500', Lost: 'bg-red-500',
};

const sourceColors: Record<string, string> = {
  'Walk-In': 'bg-teal-500',
  'Website': 'bg-indigo-500',
  'WhatsApp': 'bg-emerald-500',
  'Phone Call': 'bg-cyan-500',
  'Referral': 'bg-violet-500',
  'Email': 'bg-sky-500',
  'Other': 'bg-slate-500',
};

export default function CrmDashboardPage() {
  const [data, setData] = useState<DashboardData>(defaultData);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/dashboard');
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();
      setData({ ...defaultData, ...json });
    } catch (e) {
      console.error('Failed to fetch dashboard data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) return <div className="p-6"><Loader /></div>;

  const maxSourceCount = Math.max(...data.leadsBySource.map(s => s.count), 1);
  const maxStageValue = Math.max(...data.pipelineByStage.map(s => s.value), 1);
  const maxWonValue = Math.max(...data.topSalespeople.map(p => p.wonValue), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">CRM Dashboard</h2>
          <p className="text-slate-500 mt-1">Analytics and performance overview</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Target className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Total Leads</p>
            </div>
            <p className="text-xl font-bold text-slate-900">{data.totalLeads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Trophy className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Qualified Leads</p>
            </div>
            <p className="text-xl font-bold text-green-600">{data.qualifiedLeads}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <p className="text-sm text-slate-500">Conversion Rate</p>
            </div>
            <p className="text-xl font-bold text-purple-600">{data.conversionRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-mine-blue-800" />
              <p className="text-sm text-slate-500">Pipeline Value</p>
            </div>
            <p className="text-xl font-bold text-mine-blue-800">${data.pipelineValue.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <BarChart3 className="h-4 w-4 text-green-600" />
              <p className="text-sm text-slate-500">Won This Month</p>
            </div>
            <p className="text-xl font-bold text-green-600">{data.wonThisMonth}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Frown className="h-4 w-4 text-red-600" />
              <p className="text-sm text-slate-500">Lost This Month</p>
            </div>
            <p className="text-xl font-bold text-red-600">{data.lostThisMonth}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Lead Sources</CardTitle>
          </CardHeader>
          <CardContent>
            {data.leadsBySource.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="space-y-3">
                {data.leadsBySource.map((item) => (
                  <div key={item.source} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 w-24 truncate">{item.source}</span>
                    <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${sourceColors[item.source] || 'bg-slate-400'}`}
                        style={{ width: `${(item.count / maxSourceCount) * 100}%` }}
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
            <CardTitle className="text-base">Pipeline by Stage</CardTitle>
          </CardHeader>
          <CardContent>
            {data.pipelineByStage.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="space-y-3">
                {data.pipelineByStage.map((item) => (
                  <div key={item.stage} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 w-32 truncate">{item.stage}</span>
                    <div className="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${stageColors[item.stage] || 'bg-slate-400'}`}
                        style={{ width: `${(item.value / maxStageValue) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-700 w-20 text-right">${item.value.toLocaleString()}</span>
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
            <CardTitle className="text-base">Monthly Conversions</CardTitle>
          </CardHeader>
          <CardContent>
            {data.monthlyConversions.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="space-y-2">
                {data.monthlyConversions.map((item) => (
                  <div key={item.month} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                    <span className="text-sm text-slate-700">{item.month}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-green-600 font-medium">Won: {item.won}</span>
                      <span className="text-sm text-red-500 font-medium">Lost: {item.lost}</span>
                      <span className="text-xs text-slate-400">
                        {item.won + item.lost > 0
                          ? `${Math.round((item.won / (item.won + item.lost)) * 100)}%`
                          : '0%'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-mine-blue-800" />
              Top Salespeople
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.topSalespeople.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">No data available</p>
            ) : (
              <div className="space-y-3">
                {data.topSalespeople.map((person, idx) => (
                  <div key={person.id} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-400 w-6">{idx + 1}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-700">{person.name}</p>
                      <p className="text-xs text-slate-400">{person.wonCount} won</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden w-24">
                        <div
                          className="h-full bg-mine-blue-800 rounded-full"
                          style={{ width: `${(person.wonValue / maxWonValue) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono font-semibold text-slate-700">${person.wonValue.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
