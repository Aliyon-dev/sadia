import { CropStressResult, SustainabilityMetrics, Crop } from '@/types';

// Default crop thresholds (when no crop is specified)
const DEFAULT_OPTIMAL_MOISTURE = 50;
const DEFAULT_BASE_TEMP = 25;

/**
 * Calculates Crop Stress Index based on moisture, temperature, and crop preferences.
 *
 * Logic:
 * - Uses crop-specific optimal moisture range if crop is provided
 * - Falls back to default thresholds if no crop
 * - Moisture deviation is calculated from crop's preferred range
 * - High temperatures (> crop's preferred max) increase stress
 * - Score is capped between 0 and 100
 */
export function calculateCropStress(
  moisture: number,
  temperature: number,
  crop?: Crop
): CropStressResult {
  // Get optimal moisture range from crop or use defaults
  let optimalMoisture = DEFAULT_OPTIMAL_MOISTURE;
  let baseTempThreshold = DEFAULT_BASE_TEMP;

  if (crop) {
    // Use crop-specific thresholds
    optimalMoisture =
      (crop.preferredMoistureRange.min + crop.preferredMoistureRange.max) / 2;
    baseTempThreshold = crop.preferredTempRange.max;
  }

  // Calculate moisture deviation from optimal
  const moistureDeviation = Math.abs(moisture - optimalMoisture);

  // Calculate temperature penalty (only if above base threshold)
  const tempPenalty = temperature > baseTempThreshold ? (temperature - baseTempThreshold) * 2 : 0;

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
 * Calculates derived sustainability metrics based on current readings, stress, and crop.
 */
export function calculateSustainabilityMetrics(
  stressScore: number,
  moisture: number,
  crop?: Crop
): SustainabilityMetrics {
  const optimalMoisture = crop
    ? (crop.preferredMoistureRange.min + crop.preferredMoistureRange.max) / 2
    : DEFAULT_OPTIMAL_MOISTURE;

  // Water Efficiency: Higher when stress is low and moisture is near crop's optimal
  const moistureEfficiency = 100 - Math.abs(moisture - optimalMoisture) * 2;
  const waterEfficiency = Math.max(0, Math.min(100, Math.round(moistureEfficiency)));

  // Crop Health: Inversely proportional to stress score
  const cropHealth = Math.max(0, 100 - stressScore);

  // Irrigation Necessity: Increases with stress score and low moisture
  const necessity =
    stressScore > 50 || moisture < (crop?.preferredMoistureRange.min || 30)
      ? stressScore + (optimalMoisture - moisture)
      : stressScore;
  const irrigationNecessity = Math.max(0, Math.min(100, Math.round(necessity)));

  return {
    waterEfficiency,
    cropHealth,
    irrigationNecessity,
  };
}
