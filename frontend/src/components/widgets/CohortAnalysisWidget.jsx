import { useState, useMemo } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';

export function CohortAnalysisWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [sortBy, setSortBy] = useState('revenue'); // revenue, expansion, count

  const cohortData = useMemo(() => {
    const cohorts = {};

    data.forEach(customer => {
      const firstClose = customer['First Close Date'];
      if (!firstClose) return;

      const date = new Date(firstClose);
      if (isNaN(date.getTime())) return;

      // Group by quarter
      const quarter = Math.floor(date.getMonth() / 3) + 1;
      const cohortKey = `${date.getFullYear()} Q${quarter}`;

      if (!cohorts[cohortKey]) {
        cohorts[cohortKey] = {
          key: cohortKey,
          year: date.getFullYear(),
          quarter,
          customers: [],
          totalRevenue: 0,
          customerCount: 0,
          multiDealCustomers: 0,
          totalDeals: 0,
        };
      }

      cohorts[cohortKey].customers.push(customer);
      cohorts[cohortKey].totalRevenue += customer['Total Amount'] || 0;
      cohorts[cohortKey].customerCount += 1;
      cohorts[cohortKey].totalDeals += customer['Deal Count'] || 0;

      if ((customer['Deal Count'] || 0) > 1) {
        cohorts[cohortKey].multiDealCustomers += 1;
      }
    });

    // Calculate expansion rate and sort
    return Object.values(cohorts)
      .map(cohort => ({
        ...cohort,
        avgRevenue: cohort.customerCount > 0 ? cohort.totalRevenue / cohort.customerCount : 0,
        expansionRate: cohort.customerCount > 0
          ? (cohort.multiDealCustomers / cohort.customerCount) * 100
          : 0,
        avgDealsPerCustomer: cohort.customerCount > 0
          ? cohort.totalDeals / cohort.customerCount
          : 0,
      }))
      .sort((a, b) => {
        // Sort by year and quarter for chronological order in the view
        if (a.year !== b.year) return a.year - b.year;
        return a.quarter - b.quarter;
      });
  }, [data]);

  // Sort for display based on sortBy
  const sortedCohorts = useMemo(() => {
    const sorted = [...cohortData];
    switch (sortBy) {
      case 'revenue':
        return sorted.sort((a, b) => b.totalRevenue - a.totalRevenue);
      case 'expansion':
        return sorted.sort((a, b) => b.expansionRate - a.expansionRate);
      case 'count':
        return sorted.sort((a, b) => b.customerCount - a.customerCount);
      default:
        return sorted;
    }
  }, [cohortData, sortBy]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleCohortClick = (cohort) => {
    setModalTitle(`${cohort.key} Cohort`);
    setSelectedCustomers(cohort.customers.sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
    setModalOpen(true);
  };

  // Find best cohorts
  const bestExpansion = cohortData.reduce((best, c) =>
    c.expansionRate > (best?.expansionRate || 0) ? c : best, null);
  const bestRevenue = cohortData.reduce((best, c) =>
    c.totalRevenue > (best?.totalRevenue || 0) ? c : best, null);

  // Calculate overall stats
  const totalCustomers = cohortData.reduce((sum, c) => sum + c.customerCount, 0);
  const totalExpanders = cohortData.reduce((sum, c) => sum + c.multiDealCustomers, 0);
  const overallExpansionRate = totalCustomers > 0 ? (totalExpanders / totalCustomers) * 100 : 0;

  return (
    <Widget title="Cohort Analysis">
      <div className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Overall Expansion Rate</p>
            <p className="text-emerald-400 font-bold text-lg">{overallExpansionRate.toFixed(1)}%</p>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Best Expansion Cohort</p>
            <p className="text-purple-400 font-bold text-lg">{bestExpansion?.key || 'N/A'}</p>
            <p className="text-slate-500 text-xs">{bestExpansion?.expansionRate.toFixed(0)}%</p>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Highest Revenue Cohort</p>
            <p className="text-blue-400 font-bold text-lg">{bestRevenue?.key || 'N/A'}</p>
            <p className="text-slate-500 text-xs">{formatCurrency(bestRevenue?.totalRevenue || 0)}</p>
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex gap-2 justify-end">
          <span className="text-slate-500 text-xs self-center">Sort by:</span>
          {['revenue', 'expansion', 'count'].map((key) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`px-2 py-1 text-xs rounded ${
                sortBy === key
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
              }`}
            >
              {key === 'revenue' ? 'Revenue' : key === 'expansion' ? 'Expansion' : 'Customers'}
            </button>
          ))}
        </div>

        {/* Cohort Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left py-2 px-2 text-slate-400 font-medium text-xs">COHORT</th>
                <th className="text-right py-2 px-2 text-slate-400 font-medium text-xs">CUSTOMERS</th>
                <th className="text-right py-2 px-2 text-slate-400 font-medium text-xs">REVENUE</th>
                <th className="text-right py-2 px-2 text-slate-400 font-medium text-xs">AVG REV</th>
                <th className="text-right py-2 px-2 text-slate-400 font-medium text-xs">EXPANSION</th>
              </tr>
            </thead>
            <tbody>
              {sortedCohorts.slice(0, 8).map((cohort, index) => (
                <tr
                  key={cohort.key}
                  className="border-b border-slate-700/50 hover:bg-slate-700/30 cursor-pointer"
                  onClick={() => handleCohortClick(cohort)}
                >
                  <td className="py-2 px-2">
                    <span className="text-white font-medium">{cohort.key}</span>
                  </td>
                  <td className="text-right py-2 px-2 text-slate-300">{cohort.customerCount}</td>
                  <td className="text-right py-2 px-2 text-emerald-400 font-medium">
                    {formatCurrency(cohort.totalRevenue)}
                  </td>
                  <td className="text-right py-2 px-2 text-blue-400">
                    {formatCurrency(cohort.avgRevenue)}
                  </td>
                  <td className="text-right py-2 px-2">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-slate-700 rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-purple-500"
                          style={{ width: `${Math.min(cohort.expansionRate, 100)}%` }}
                        />
                      </div>
                      <span className="text-purple-400 text-xs w-10 text-right">
                        {cohort.expansionRate.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-slate-500 text-xs text-center">
          Click a cohort to view customers • Expansion = customers with multiple deals
        </p>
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
