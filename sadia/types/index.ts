export interface SensorData {
  soil_moisture: number;
  temperature: number;
  humidity: number;
  timestamp: number;
}

export type HistoryData = Record<string, SensorData>;

export interface CropStressResult {
  score: number;
  status: 'Optimal' | 'Monitor Closely' | 'Irrigate Now';
  color: string;
}

export interface SustainabilityMetrics {
  waterEfficiency: number;
  cropHealth: number;
  irrigationNecessity: number;
}
