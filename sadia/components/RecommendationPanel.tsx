import React from 'react';
import { calculateCropStress, calculateSustainabilityMetrics } from '@/lib/irrigationLogic';
import { Droplets, AlertTriangle, Leaf, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CropStressResult, Crop } from '@/types';

interface RecommendationPanelProps {
  moisture: number;
  temperature: number;
  crop?: Crop;
}

export function RecommendationPanel({ moisture, temperature, crop }: RecommendationPanelProps) {
  const stressResult = calculateCropStress(moisture, temperature, crop);
  const metrics = calculateSustainabilityMetrics(stressResult.score, moisture, crop);

  const getStatusIcon = (status: CropStressResult['status']) => {
    switch (status) {
      case 'Optimal':
        return <Leaf className="w-6 h-6 text-green-600" />;
      case 'Monitor Closely':
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />;
      case 'Irrigate Now':
        return <Droplets className="w-6 h-6 text-red-600" />;
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* AI Recommendation Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 mb-4">
          <Settings className="w-5 h-5 text-gray-400" />
          <h2 className="text-xl font-semibold text-gray-800">Irrigation Recommendation</h2>
        </div>

        {crop && (
          <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
            Optimized for <span className="font-semibold text-blue-700">{crop.name}</span> • Moisture: {crop.preferredMoistureRange.min}–{crop.preferredMoistureRange.max}%
          </p>
        )}

        <div className={cn('p-6 rounded-xl flex items-center gap-4 border', stressResult.color.includes('green') ? 'border-green-200' : stressResult.color.includes('yellow') ? 'border-yellow-200' : 'border-red-200')}>
          <div className={cn('p-3 rounded-full', stressResult.color)}>
            {getStatusIcon(stressResult.status)}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Status</p>
            <p className={cn('text-2xl font-bold', stressResult.color.split(' ')[0])}>
              {stressResult.status}
            </p>
          </div>
        </div>

        <div className="flex justify-between items-center py-4 border-b border-gray-100">
          <span className="text-gray-600 font-medium">Crop Stress Index</span>
          <span className="text-2xl font-semibold text-gray-900">{stressResult.score}<span className="text-sm font-normal text-gray-500 ml-1">/ 100</span></span>
        </div>
      </div>

      {/* Sustainability Metrics Section */}
      <div className="space-y-4 bg-gray-50 p-6 rounded-xl border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Leaf className="w-5 h-5 text-green-600" />
          Sustainability Overview
        </h3>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium text-gray-600">Water Efficiency</span>
              <span className="text-sm font-semibold text-green-600">{metrics.waterEfficiency}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full" style={{ width: `${metrics.waterEfficiency}%` }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium text-gray-600">Crop Health</span>
              <span className="text-sm font-semibold text-blue-600">{metrics.cropHealth}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${metrics.cropHealth}%` }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm font-medium text-gray-600">Irrigation Necessity</span>
              <span className="text-sm font-semibold text-orange-500">{metrics.irrigationNecessity}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-orange-400 h-2 rounded-full" style={{ width: `${metrics.irrigationNecessity}%` }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

