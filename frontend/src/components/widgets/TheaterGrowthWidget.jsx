import { useState, useMemo } from 'react';
import { Widget } from './Widget';
import { DrillDownModal, defaultCustomerColumns } from '../DrillDownModal';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { countryToTheater, THEATER_COLORS } from '../../utils/theaterMapping';

export function TheaterGrowthWidget({ data, onUpdateCustomer }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [selectedCustomers, setSelectedCustomers] = useState([]);

  const { chartData, theaterStats, theaterCustomers } = useMemo(() => {
    const monthlyByTheater = {};
    const theaterCustomers = { AMER: [], EMEA: [], APAC: [] };

    data.forEach(customer => {
      const firstClose = customer['First Close Date'];
      if (!firstClose) return;

      const date = new Date(firstClose);
      if (isNaN(date.getTime())) return;

      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const theater = countryToTheater(customer['Country/Region']);

      if (!monthlyByTheater[monthKey]) {
        monthlyByTheater[monthKey] = { AMER: 0, EMEA: 0, APAC: 0 };
      }

      monthlyByTheater[monthKey][theater] += customer['Total Amount'] || 0;
      theaterCustomers[theater].push(customer);
    });

    // Sort and format chart data
    const sortedMonths = Object.keys(monthlyByTheater).sort();
    const chartData = sortedMonths.map(month => ({
      month,
      displayMonth: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      AMER: monthlyByTheater[month].AMER,
      EMEA: monthlyByTheater[month].EMEA,
      APAC: monthlyByTheater[month].APAC,
    }));

    // Calculate growth rates (comparing last 3 months vs previous 3 months)
    const theaterStats = {};
    ['AMER', 'EMEA', 'APAC'].forEach(theater => {
      const values = chartData.map(d => d[theater]);
      const totalRevenue = values.reduce((sum, v) => sum + v, 0);

      // Last 3 vs previous 3 months growth
      let growth = null;
      if (chartData.length >= 6) {
        const recent = chartData.slice(-3).reduce((sum, d) => sum + d[theater], 0);
        const previous = chartData.slice(-6, -3).reduce((sum, d) => sum + d[theater], 0);
        if (previous > 0) {
          growth = ((recent - previous) / previous) * 100;
        }
      } else if (chartData.length >= 2) {
        // Month-over-month if not enough data
        const last = chartData[chartData.length - 1][theater];
        const prev = chartData[chartData.length - 2][theater];
        if (prev > 0) {
          growth = ((last - prev) / prev) * 100;
        }
      }

      // Calculate average monthly revenue
      const avgMonthly = chartData.length > 0 ? totalRevenue / chartData.length : 0;

      theaterStats[theater] = {
        totalRevenue,
        growth,
        avgMonthly,
        customerCount: theaterCustomers[theater].length,
      };
    });

    return { chartData, theaterStats, theaterCustomers };
  }, [data]);

  const formatCurrency = (value) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };

  const handleTheaterClick = (theater) => {
    setModalTitle(`${theater} Customers`);
    setSelectedCustomers(
      theaterCustomers[theater].sort((a, b) => (b['Total Amount'] || 0) - (a['Total Amount'] || 0))
    );
    setModalOpen(true);
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium mb-2">{payload[0]?.payload?.displayMonth}</p>
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.name}: {formatCurrency(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Find fastest growing theater
  const fastestGrowing = Object.entries(theaterStats)
    .filter(([_, stats]) => stats.growth !== null)
    .sort((a, b) => (b[1].growth || 0) - (a[1].growth || 0))[0];

  return (
    <Widget title="Revenue Growth by Theater">
      <div className="space-y-5">
        {/* Growth Cards */}
        <div className="grid grid-cols-3 gap-4">
          {['AMER', 'EMEA', 'APAC'].map(theater => {
            const stats = theaterStats[theater];
            const growth = stats.growth;
            return (
              <div
                key={theater}
                className="bg-slate-700/50 rounded-lg p-4 cursor-pointer hover:bg-slate-700 transition-colors"
                onClick={() => handleTheaterClick(theater)}
                style={{ borderLeft: `4px solid ${THEATER_COLORS[theater]}` }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-semibold">{theater}</span>
                  {growth !== null && (
                    <span className={`text-sm font-bold px-2 py-0.5 rounded ${growth >= 0 ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
                      {growth >= 0 ? '+' : ''}{growth.toFixed(0)}%
                    </span>
                  )}
                </div>
                <p className="text-emerald-400 font-bold text-lg">{formatCurrency(stats.totalRevenue)}</p>
                <p className="text-slate-400 text-xs mt-1">{stats.customerCount} customers</p>
              </div>
            );
          })}
        </div>

        {/* Fastest Growing Badge */}
        {fastestGrowing && fastestGrowing[1].growth > 0 && (
          <div className="bg-emerald-900/30 border border-emerald-700/50 rounded-lg py-2 px-4 text-center">
            <span className="text-emerald-400 text-sm">
              Fastest Growing: <strong>{fastestGrowing[0]}</strong> (+{fastestGrowing[1].growth.toFixed(0)}% QoQ)
            </span>
          </div>
        )}

        {/* Chart with better spacing */}
        <div style={{ height: 220, marginTop: 16 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis
                dataKey="displayMonth"
                tick={{ fill: '#111827', fontSize: 11 }}
                axisLine={{ stroke: '#4B5563' }}
                tickMargin={8}
              />
              <YAxis
                tick={{ fill: '#111827', fontSize: 11 }}
                axisLine={{ stroke: '#4B5563' }}
                tickFormatter={formatCurrency}
                width={55}
                tickMargin={4}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ paddingTop: 12 }}
                iconType="circle"
                iconSize={8}
                formatter={(value) => <span style={{ color: '#E5E7EB', fontSize: 12, marginLeft: 4 }}>{value}</span>}
              />
              <Line
                type="monotone"
                dataKey="AMER"
                stroke={THEATER_COLORS.AMER}
                strokeWidth={2.5}
                dot={{ fill: THEATER_COLORS.AMER, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
              />
              <Line
                type="monotone"
                dataKey="EMEA"
                stroke={THEATER_COLORS.EMEA}
                strokeWidth={2.5}
                dot={{ fill: THEATER_COLORS.EMEA, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
              />
              <Line
                type="monotone"
                dataKey="APAC"
                stroke={THEATER_COLORS.APAC}
                strokeWidth={2.5}
                dot={{ fill: THEATER_COLORS.APAC, strokeWidth: 0, r: 4 }}
                activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <p className="text-slate-500 text-xs text-center pt-1">
          Growth compares last 3 months vs previous 3 months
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
