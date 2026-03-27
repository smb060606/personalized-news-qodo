import { useState, useMemo } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import { getConsolidatedIndustry } from '../../utils/industryMapping';
import { countryToTheater } from '../../utils/theaterMapping';
import { getSegmentLabel, ENTERPRISE_THRESHOLDS } from '../../services/api';

export function ICPAnalysisWidget({ data, onUpdateCustomer, enterpriseThreshold = ENTERPRISE_THRESHOLDS.THRESHOLD_5000 }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [viewMode, setViewMode] = useState('traits'); // traits, segments

  const analysis = useMemo(() => {
    // Sort by revenue and get top 20%
    const sorted = [...data].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0));
    const top20PercentCount = Math.ceil(sorted.length * 0.2);
    const top20 = sorted.slice(0, top20PercentCount);
    const bottom80 = sorted.slice(top20PercentCount);

    // Analyze traits of top 20%
    const top20Revenue = top20.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);
    const totalRevenue = data.reduce((sum, c) => sum + (c['Total Amount'] || 0), 0);

    // Employee size distribution - uses centralized segment classification
    const getEmployeeSegment = (emp) => {
      if (!emp || emp <= 0) return 'Unknown';
      return getSegmentLabel(emp, enterpriseThreshold);
    };

    // Analyze top 20%
    const top20EmployeeSegments = {};
    const top20Industries = {};
    const top20Theaters = {};
    let top20TotalEmployees = 0;
    let top20EmployeeCount = 0;

    top20.forEach(c => {
      const segment = getEmployeeSegment(c['Number of Employees']);
      top20EmployeeSegments[segment] = (top20EmployeeSegments[segment] || 0) + 1;

      const industry = getConsolidatedIndustry(c['Clay Enriched Industry']);
      top20Industries[industry] = (top20Industries[industry] || 0) + 1;

      const theater = countryToTheater(c['Country/Region']);
      top20Theaters[theater] = (top20Theaters[theater] || 0) + 1;

      if (c['Number of Employees'] > 0) {
        top20TotalEmployees += c['Number of Employees'];
        top20EmployeeCount++;
      }
    });

    // Analyze bottom 80% for comparison
    const bottom80EmployeeSegments = {};
    const bottom80Industries = {};
    const bottom80Theaters = {};

    bottom80.forEach(c => {
      const segment = getEmployeeSegment(c['Number of Employees']);
      bottom80EmployeeSegments[segment] = (bottom80EmployeeSegments[segment] || 0) + 1;

      const industry = getConsolidatedIndustry(c['Clay Enriched Industry']);
      bottom80Industries[industry] = (bottom80Industries[industry] || 0) + 1;

      const theater = countryToTheater(c['Country/Region']);
      bottom80Theaters[theater] = (bottom80Theaters[theater] || 0) + 1;
    });

    // Calculate segment performance (employee × industry × theater combinations)
    const segmentPerformance = {};
    data.forEach(c => {
      const empSegment = getEmployeeSegment(c['Number of Employees']);
      const industry = getConsolidatedIndustry(c['Clay Enriched Industry']);
      const theater = countryToTheater(c['Country/Region']);
      const key = `${empSegment}|${industry}|${theater}`;

      if (!segmentPerformance[key]) {
        segmentPerformance[key] = {
          empSegment,
          industry,
          theater,
          customers: [],
          revenue: 0,
          count: 0,
        };
      }
      segmentPerformance[key].customers.push(c);
      segmentPerformance[key].revenue += c['Total Amount'] || 0;
      segmentPerformance[key].count += 1;
    });

    // Sort segments by revenue
    const topSegments = Object.values(segmentPerformance)
      .filter(s => s.count >= 2) // At least 2 customers to be meaningful
      .map(s => ({
        ...s,
        avgRevenue: s.revenue / s.count,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Get top traits (mode for each dimension)
    const getTopN = (obj, n = 3) => Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([key, count]) => ({ key, count, pct: (count / top20.length) * 100 }));

    return {
      top20,
      top20Count: top20.length,
      top20Revenue,
      top20RevenueShare: (top20Revenue / totalRevenue) * 100,
      avgEmployees: top20EmployeeCount > 0 ? top20TotalEmployees / top20EmployeeCount : 0,
      topEmployeeSegments: getTopN(top20EmployeeSegments),
      topIndustries: getTopN(top20Industries),
      topTheaters: getTopN(top20Theaters),
      topSegments,
      // Comparison data
      bottom80Industries,
      bottom80EmployeeSegments,
    };
  }, [data, enterpriseThreshold]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleTop20Click = () => {
    setModalTitle('Top 20% Revenue Customers');
    setSelectedCustomers(analysis.top20);
    setModalOpen(true);
  };

  const handleSegmentClick = (segment) => {
    setModalTitle(`${segment.empSegment} × ${segment.industry} × ${segment.theater}`);
    setSelectedCustomers(segment.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  return (
    <Widget title="ICP Analysis (Ideal Customer Profile)">
      <div className="space-y-4">
        {/* Summary */}
        <div
          className="bg-gradient-to-r from-emerald-900/30 to-blue-900/30 rounded-lg p-3 cursor-pointer hover:from-emerald-900/50 hover:to-blue-900/50"
          onClick={handleTop20Click}
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="text-slate-400 text-xs">Top 20% Customers</p>
              <p className="text-white font-bold text-xl">{analysis.top20Count} customers</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-xs">Drive</p>
              <p className="text-emerald-400 font-bold text-xl">{analysis.top20RevenueShare.toFixed(0)}% of revenue</p>
            </div>
          </div>
        </div>

        {/* View Toggle */}
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('traits')}
            className={`flex-1 px-3 py-2 text-xs rounded ${
              viewMode === 'traits'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            Common Traits
          </button>
          <button
            onClick={() => setViewMode('segments')}
            className={`flex-1 px-3 py-2 text-xs rounded ${
              viewMode === 'segments'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
            }`}
          >
            Best Segments
          </button>
        </div>

        {viewMode === 'traits' ? (
          <div className="space-y-3">
            {/* Employee Segments */}
            <div>
              <p className="text-slate-400 text-xs mb-2">COMPANY SIZE</p>
              <div className="space-y-1">
                {analysis.topEmployeeSegments.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-700 rounded-full h-5 overflow-hidden">
                      <div
                        className="h-full bg-blue-500 flex items-center px-2"
                        style={{ width: `${item.pct}%` }}
                      >
                        <span className="text-white text-xs truncate">{item.key}</span>
                      </div>
                    </div>
                    <span className="text-slate-400 text-xs w-12 text-right">{item.pct.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Industries */}
            <div>
              <p className="text-slate-400 text-xs mb-2">INDUSTRY</p>
              <div className="space-y-1">
                {analysis.topIndustries.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-700 rounded-full h-5 overflow-hidden">
                      <div
                        className="h-full bg-purple-500 flex items-center px-2"
                        style={{ width: `${item.pct}%` }}
                      >
                        <span className="text-white text-xs truncate">{item.key}</span>
                      </div>
                    </div>
                    <span className="text-slate-400 text-xs w-12 text-right">{item.pct.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Theaters */}
            <div>
              <p className="text-slate-400 text-xs mb-2">REGION</p>
              <div className="space-y-1">
                {analysis.topTheaters.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-700 rounded-full h-5 overflow-hidden">
                      <div
                        className="h-full bg-amber-500 flex items-center px-2"
                        style={{ width: `${item.pct}%` }}
                      >
                        <span className="text-white text-xs truncate">{item.key}</span>
                      </div>
                    </div>
                    <span className="text-slate-400 text-xs w-12 text-right">{item.pct.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-slate-500 text-xs">
              Avg employee count: {Math.round(analysis.avgEmployees).toLocaleString()}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-slate-400 text-xs">TOP PERFORMING SEGMENTS (Size × Industry × Region)</p>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {analysis.topSegments.map((segment, i) => (
                <div
                  key={i}
                  className="bg-slate-700/50 rounded p-2 hover:bg-slate-700 cursor-pointer"
                  onClick={() => handleSegmentClick(segment)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-xs truncate">{segment.empSegment}</p>
                      <p className="text-slate-400 text-xs truncate">{segment.industry}</p>
                      <p className="text-slate-500 text-xs">{segment.theater}</p>
                    </div>
                    <div className="text-right ml-2">
                      <p className="text-emerald-400 font-medium text-sm">{formatCurrency(segment.revenue)}</p>
                      <p className="text-slate-500 text-xs">{segment.count} customers</p>
                      <p className="text-blue-400 text-xs">avg {formatCurrency(segment.avgRevenue)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        data={selectedCustomers}
        columns={defaultCustomerColumns}
        onUpdateCustomer={onUpdateCustomer}
      />
    </Widget>
  );
}
