import React, { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import api from '../services/api';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function UsageAnalyticsChart() {
  const [scope, setScope] = useState('7d');
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch metrics whenever the time scope changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api.get(`/analytics/usage?scope=${scope}`)
      .then(({ data }) => {
        if (active) setMetrics(data);
      })
      .catch((err) => {
        console.error("Analytics fetch error:", err);
        if (active) setError("Failed to load analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [scope]);

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280', border: '1px dashed #e5e7eb', borderRadius: '8px' }}>
        Loading real-time tenant telemetry...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#dc2626', border: '1px solid #fee2e2', borderRadius: '8px', background: '#fef2f2' }}>
        {error}
      </div>
    );
  }

  if (!metrics) return null;

  // Transform Backend Data for Chart.js
  const labels = metrics.series.map((item) => item._id);
  const debitDollars = metrics.series.map((item) => (item.debitCents / 100).toFixed(2));
  const creditDollars = metrics.series.map((item) => (item.creditCents / 100).toFixed(2));

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Resource Expenditure ($ USD)',
        data: debitDollars,
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 6
      },
      {
        label: 'Top-ups / Credits ($ USD)',
        data: creditDollars,
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: false,
        tension: 0.35,
        borderDash: [5, 5]
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: {
        mode: 'index',
        intersect: false,
        callbacks: {
          label: (context) => {
            return `${context.dataset.label}: $${context.raw}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => '$' + value
        },
        grid: {
          color: '#f3f4f6'
        }
      },
      x: {
        grid: {
          display: false
        }
      }
    }
  };

  return (
    <div style={{ 
      padding: '1.5rem', 
      background: 'white', 
      border: '1px solid #e5e7eb', 
      borderRadius: '8px', 
      marginBottom: '2rem',
      boxShadow: '0 1px 3px rgba(0,0,0,0.05)' 
    }}>
      {/* Header Section: Title & Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem', color: '#111827' }}>Resource Expenditure & Quota</h3>
          <div style={{ fontSize: '0.9rem', color: '#4b5563' }}>
            Quota Used: <strong style={{ color: metrics.summary.utilizationPct > 80 ? '#dc2626' : '#059669' }}>
              ${(metrics.summary.totalExpenditureCents / 100).toFixed(2)}
            </strong> 
            {' '}/ ${(metrics.summary.spendingLimitCents / 100).toFixed(2)} 
            {' '}({metrics.summary.utilizationPct}%)
          </div>
        </div>

        {/* Time Scope Switcher */}
        <div style={{ background: '#f3f4f6', padding: '4px', borderRadius: '6px', display: 'flex', gap: '4px' }}>
          {['24h', '7d', '30d'].map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              style={{
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: '600',
                backgroundColor: scope === s ? 'white' : 'transparent',
                color: scope === s ? '#111827' : '#6b7280',
                boxShadow: scope === s ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
              }}
            >
              {s.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas */}
      <div style={{ height: '320px', marginTop: '1.5rem' }}>
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
}
