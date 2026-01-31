import { useEffect, useState } from 'react';
import api from '../api/axios';
import Layout from '../components/Layout';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { AlertCircle, TrendingUp, DollarSign, Package } from 'lucide-react';
import { io } from 'socket.io-client';

const StatCard = ({ title, value, icon, color }) => (
  <div className="flex items-center gap-4 bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl shadow-lg p-6 min-w-[220px] hover:scale-105 transition-transform duration-300">
    <div
      className="flex items-center justify-center w-14 h-14 rounded-full text-white text-xl shadow"
      style={{ backgroundColor: `${color}20`, color }}
    >
      {icon}
    </div>
    <div>
      <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
      <div className="text-2xl font-bold text-white">{value}</div>
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();

    const socket = io('/', { path: '/socket.io' });
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.tenant?._id) socket.emit('join_tenant', user.tenant._id);

    socket.on('stock_update', () => fetchStats());

    const interval = setInterval(fetchStats, 30000);
    return () => {
      clearInterval(interval);
      socket.disconnect();
    };
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/dashboard/stats');
      setStats(res.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  if (loading)
    return (
      <Layout>
        <div className="text-white text-lg font-semibold">Loading Dashboard...</div>
      </Layout>
    );

  if (!stats)
    return (
      <Layout>
        <div className="text-white text-lg font-semibold">Error loading stats</div>
      </Layout>
    );

  return (
    <Layout>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <div className="text-slate-400 text-sm">
          {new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-10 w-full">
        <StatCard
          title="Total Inventory Value"
          value={`$${stats.totalValue.toLocaleString()}`}
          icon={<DollarSign size={24} />}
          color="#10b981"
        />
        <StatCard
          title="Low Stock Alerts"
          value={stats.lowStockAlerts.length}
          icon={<AlertCircle size={24} />}
          color="#ef4444"
        />
        <StatCard
          title="Top Selling Item"
          value={stats.topSellers[0]?.name.split(' - ')[0] || 'N/A'}
          icon={<TrendingUp size={24} />}
          color="#3b82f6"
        />
        <StatCard
          title="Total Movements (7d)"
          value={stats.movements.reduce((acc, curr) => acc + curr.inbound + curr.outbound, 0)}
          icon={<Package size={24} />}
          color="#8b5cf6"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10 w-full">
        {/* Stock Movement */}
        <div className="bg-slate-900 rounded-2xl shadow-lg p-4 sm:p-6 min-w-0">
          <h2 className="text-white font-semibold text-lg mb-4">Stock Movements (Last 7 Days)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={stats.movements}>
              <defs>
                <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorOut" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="_id" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              />
              <Area type="monotone" dataKey="inbound" name="Inbound" stroke="#10b981" fill="url(#colorIn)" />
              <Area type="monotone" dataKey="outbound" name="Outbound" stroke="#ef4444" fill="url(#colorOut)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Sellers */}
        <div className="bg-slate-900 rounded-2xl shadow-lg p-4 sm:p-6 min-w-0">
          <h2 className="text-white font-semibold text-lg mb-4">Top 5 Sellers (30 Days)</h2>
          <div className="flex flex-col gap-3">
            {stats.topSellers.length > 0 ? (
              stats.topSellers.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-slate-800 rounded-lg p-3 hover:bg-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-bold">#{idx + 1}</span>
                    <span className="text-white">{item.name}</span>
                  </div>
                  <span className="text-green-400 font-medium">{item.sold} sold</span>
                </div>
              ))
            ) : (
              <p className="text-slate-400">No sales data yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {stats.lowStockAlerts.length > 0 && (
        <div className="bg-slate-900 rounded-2xl shadow-lg p-4 sm:p-6 min-w-0 overflow-x-auto">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle size={20} color="#ef4444" />
            <h2 className="text-white font-semibold text-lg">Critical Stock Alerts</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-[600px] w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-800 text-slate-400">
                  <th className="py-2 px-3 text-left">Product Variant</th>
                  <th className="py-2 px-3 text-left">Current Stock</th>
                  <th className="py-2 px-3 text-left">Threshold</th>
                  <th className="py-2 px-3 text-left">Pending PO</th>
                  <th className="py-2 px-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.lowStockAlerts.map(alert => (
                  <tr key={alert.id} className="even:bg-slate-800 odd:bg-slate-700">
                    <td className="py-2 px-3 text-white">{alert.name}</td>
                    <td className="py-2 px-3 text-red-500 font-medium">{alert.stock}</td>
                    <td className="py-2 px-3 text-white">{alert.threshold}</td>
                    <td className="py-2 px-3 text-green-400">+{alert.pending}</td>
                    <td className="py-2 px-3">
                      <span className="bg-red-600 text-white text-xs font-semibold px-2 py-1 rounded-full">
                        Restock Needed
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}
