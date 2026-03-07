import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { HistoryData, Crop } from '@/types';
import { format } from 'date-fns';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

interface HistoryChartProps {
  historyData: HistoryData | null;
  crop?: Crop;
}

export function HistoryChart({ historyData }: HistoryChartProps) {
  const chartData = useMemo(() => {
    if (!historyData) return null;

    // Convert object to array and sort by timestamp
    const dataPoints = Object.values(historyData).sort(
      (a, b) => a.timestamp - b.timestamp
    );

    // Get last 20 data points for better readability
    const recentData = dataPoints.slice(-20);

    const labels = recentData.map((d) => format(new Date(d.timestamp), 'HH:mm'));
    const moistureData = recentData.map((d) => d.moisture);

    return {
      labels,
      datasets: [
        {
          fill: true,
          label: 'Soil Moisture (%)',
          data: moistureData,
          borderColor: 'rgb(34, 197, 94)', // Tailwind green-500
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          borderWidth: 2,
          pointRadius: 3,
          pointBackgroundColor: 'rgb(34, 197, 94)',
          tension: 0.4, // Smooth curve
        },
      ],
    };
  }, [historyData]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        titleColor: '#1f2937',
        bodyColor: '#4b5563',
        borderColor: '#e5e7eb',
        borderWidth: 1,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: '#f3f4f6', // Tailwind gray-100
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#9ca3af', // Tailwind gray-400
          stepSize: 25,
        },
      },
      x: {
        grid: {
          display: false,
        },
        border: {
          display: false,
        },
        ticks: {
          color: '#9ca3af',
          maxTicksLimit: 8,
        },
      },
    },
    interaction: {
      mode: 'nearest' as const,
      axis: 'x' as const,
      intersect: false,
    },
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mt-6 h-96 flex flex-col">
      <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
        Soil Moisture Trends
      </h3>
      <div className="flex-1 w-full min-h-0 relative">
        {chartData ? (
          <Line options={options} data={chartData} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            Waiting for historical data...
          </div>
        )}
      </div>
    </div>
  );
}
