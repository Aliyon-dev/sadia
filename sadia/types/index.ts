export interface SensorData {
  moisture: number;
  temperature: number;
  humidity: number;
  ec: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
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
