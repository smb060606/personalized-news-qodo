import { useState, useMemo } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export function DealTrendsWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  const { chartData, monthlyCustomers } = useMemo(() => {
    const monthlyData = {};
    const customersByMonth = {};

    data.forEach(customer => {
      const firstClose = customer['First Close Date'];
      if (!firstClose) return;

      const date = new Date(firstClose);
      if (isNaN(date.getTime())) return;

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          totalRevenue: 0,
          dealCount: 0,
          customerCount: 0,
        };
        customersByMonth[monthKey] = [];
      }

      monthlyData[monthKey].totalRevenue += customer['Total Amount'] || 0;
      monthlyData[monthKey].dealCount += customer['Deal Count'] || 0;
      monthlyData[monthKey].customerCount += 1;
      customersByMonth[monthKey].push(customer);
    });

    // Sort by month and calculate avg deal size
    const sortedMonths = Object.keys(monthlyData).sort();
    const chartData = sortedMonths.map(month => {
      const d = monthlyData[month];
      return {
        month,
        displayMonth: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        revenue: d.totalRevenue,
        dealCount: d.dealCount,
        avgDealSize: d.dealCount > 0 ? d.totalRevenue / d.dealCount : 0,
        customerCount: d.customerCount,
      };
    });

    return { chartData, monthlyCustomers: customersByMonth };
  }, [data]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleBarClick = (data) => {
    if (data && data.activePayload) {
      const month = data.activePayload[0]?.payload?.month;
      if (month && monthlyCustomers[month]) {
        setSelectedMonth(month);
        setSelectedCustomers(monthlyCustomers[month].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0)));
        setModalOpen(true);
      }
    }
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">{data.displayMonth}</p>
          <p className="text-emerald-400 text-sm">Revenue: {formatCurrency(data.revenue)}</p>
          <p className="text-blue-400 text-sm">Deals: {data.dealCount}</p>
          <p className="text-purple-400 text-sm">Avg Deal Size: {formatCurrency(data.avgDealSize)}</p>
          <p className="text-slate-400 text-sm">Customers: {data.customerCount}</p>
          <p className="text-slate-500 text-xs mt-1">Click to view details</p>
        </div>
      );
    }
    return null;
  };

  // Calculate summary stats
  const totalRevenue = chartData.reduce((sum, d) => sum + d.revenue, 0);
  const totalDeals = chartData.reduce((sum, d) => sum + d.dealCount, 0);
  const overallAvgDealSize = totalDeals > 0 ? totalRevenue / totalDeals : 0;

  // Calculate month-over-month growth
  let revenueGrowth = null;
  if (chartData.length >= 2) {
    const lastMonth = chartData[chartData.length - 1].revenue;
    const prevMonth = chartData[chartData.length - 2].revenue;
    if (prevMonth > 0) {
      revenueGrowth = ((lastMonth - prevMonth) / prevMonth) * 100;
    }
  }

  return (
    <Widget title="Deal Trends Over Time">
      <div className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-3">
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Total Revenue</p>
            <p className="text-emerald-400 font-bold text-lg">{formatCurrency(totalRevenue)}</p>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Total Deals</p>
            <p className="text-blue-400 font-bold text-lg">{totalDeals}</p>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">Avg Deal Size</p>
            <p className="text-purple-400 font-bold text-lg">{formatCurrency(overallAvgDealSize)}</p>
          </div>
          <div className="bg-slate-700/50 rounded-lg p-3 text-center">
            <p className="text-slate-400 text-xs">MoM Growth</p>
            <p className={`font-bold text-lg ${revenueGrowth !== null ? (revenueGrowth >= 0 ? 'text-emerald-400' : 'text-red-400') : 'text-slate-400'}`}>
              {revenueGrowth !== null ? `${revenueGrowth >= 0 ? '+' : ''}${revenueGrowth.toFixed(0)}%` : 'N/A'}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} onClick={handleBarClick} style={{ cursor: 'pointer' }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="displayMonth"
                tick={{ fill: '#111827', fontSize: 11 }}
                axisLine={{ stroke: '#4B5563' }}
              />
              <YAxis
                yAxisId="revenue"
                tick={{ fill: '#10B981', fontSize: 11 }}
                axisLine={{ stroke: '#10B981' }}
                tickFormatter={formatCurrency}
              />
              <YAxis
                yAxisId="avgDeal"
                orientation="right"
                tick={{ fill: '#A855F7', fontSize: 11 }}
                axisLine={{ stroke: '#A855F7' }}
                tickFormatter={formatCurrency}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ paddingTop: 10 }}
                formatter={(value) => <span style={{ color: '#111827', fontSize: 12 }}>{value}</span>}
              />
              <Bar
                yAxisId="revenue"
                dataKey="revenue"
                name="Revenue"
                fill="#10B981"
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="avgDeal"
                type="monotone"
                dataKey="avgDealSize"
                name="Avg Deal Size"
                stroke="#A855F7"
                strokeWidth={2}
                dot={{ fill: '#A855F7', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <DrillDownModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Deals in ${selectedMonth ? new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : ''}`}
        data={selectedCustomers}
        columns={defaultCustomerColumns}
        onUpdateCustomer={onUpdateCustomer}
      />
    </Widget>
  );
}
