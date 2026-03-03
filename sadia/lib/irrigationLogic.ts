import { CropStressResult, SustainabilityMetrics } from '@/types';

/**
 * Calculates Crop Stress Index based on moisture and temperature.
 *
 * Logic:
 * - Optimal soil moisture is ~50%.
 * - Moisture deficit = absolute difference from 50%.
 * - High temperatures (> 25°C) increase stress.
 * - Score is capped between 0 and 100.
 */
export function calculateCropStress(moisture: number, temperature: number): CropStressResult {
  const OPTIMAL_MOISTURE = 50;
  const BASE_TEMP = 25;

  // Calculate moisture deviation
  const moistureDeviation = Math.abs(moisture - OPTIMAL_MOISTURE);

  // Calculate temperature penalty (only if above 25°C)
  const tempPenalty = temperature > BASE_TEMP ? (temperature - BASE_TEMP) * 2 : 0;

  // Calculate stress score (weighted)
  // Moisture deviation contributes up to 70%, temperature penalty up to 30%
  let stressScore = (moistureDeviation * 1.4) + tempPenalty;

  // Clamp score between 0 and 100
  stressScore = Math.max(0, Math.min(100, Math.round(stressScore)));

  // Determine status and color based on score
  if (stressScore < 30) {
    return { score: stressScore, status: 'Optimal', color: 'text-green-600 bg-green-100' };
  } else if (stressScore < 60) {
    return { score: stressScore, status: 'Monitor Closely', color: 'text-yellow-600 bg-yellow-100' };
  } else {
    return { score: stressScore, status: 'Irrigate Now', color: 'text-red-600 bg-red-100' };
  }
}

/**
 * Calculates derived sustainability metrics based on current readings and stress.
 */
export function calculateSustainabilityMetrics(
  stressScore: number,
  moisture: number
): SustainabilityMetrics {
  // Water Efficiency: Higher when stress is low and moisture is near optimal without over-watering.
  // We assume keeping moisture between 40-60 is highly efficient.
  const moistureEfficiency = 100 - Math.abs(moisture - 50) * 2;
  const waterEfficiency = Math.max(0, Math.min(100, Math.round(moistureEfficiency)));

  // Crop Health: Inversely proportional to stress score.
  const cropHealth = Math.max(0, 100 - stressScore);

  // Irrigation Necessity: Increases with stress score and low moisture.
  const necessity = stressScore > 50 || moisture < 30 ? stressScore + (50 - moisture) : stressScore;
  const irrigationNecessity = Math.max(0, Math.min(100, Math.round(necessity)));

  return {
    waterEfficiency,
    cropHealth,
    irrigationNecessity,
  };
}
