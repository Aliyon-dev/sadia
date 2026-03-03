import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  className?: string;
  trend?: string; // e.g. "Up 2%" or "Down 1%"
}

export function MetricCard({ title, value, unit, icon: Icon, className, trend }: MetricCardProps) {
  return (
    <div
      className={cn(
        'bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-500">{title}</h3>
        <div className="p-2 bg-green-50 rounded-lg">
          <Icon className="w-5 h-5 text-green-600" />
        </div>
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-3xl font-semibold text-gray-900">{value}</span>
        {unit && <span className="text-sm font-medium text-gray-500">{unit}</span>}
      </div>
      {trend && (
        <p className="mt-2 text-xs font-medium text-green-600">
          {trend}
        </p>
      )}
    </div>
  );
}
