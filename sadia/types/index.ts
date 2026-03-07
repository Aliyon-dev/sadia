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

// Chat-related types
export enum ChatErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  API_ERROR = 'API_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  RATE_LIMIT = 'RATE_LIMIT',
  TIMEOUT = 'TIMEOUT',
  UNKNOWN = 'UNKNOWN',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  error?: {
    type: ChatErrorType;
    message: string;
    code: string;
    suggestion?: string;
  };
}

export interface ChatErrorResponse {
  error: string;
  errorType: ChatErrorType;
  errorCode: string;
  suggestion?: string;
}

export interface ChatResponse {
  reply: string;
  model?: string;
  tokensUsed?: number;
}

export interface QuickAction {
  id: string;
  label: string;
  prompt: string;
  icon?: string;
}

export interface ChatHistory {
  sessionId: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

// Authentication & User types
export interface User {
  userId: string;
  email: string;
  createdAt: number;
  onboardingCompleted: boolean;
}

// Box/Device types
export interface Box {
  boxSerialNumber: string;
  name: string;
  connectedAt: number;
  status: 'online' | 'offline';
}

// Crop types
export interface Crop {
  cropId: string;
  name: string;
  soilType: string;
  preferredMoistureRange: {
    min: number;
    max: number;
  };
  preferredTempRange: {
    min: number;
    max: number;
  };
}

// User's selected crop with custom data
export interface UserSelectedCrop {
  cropId: string;
  cropRef: string; // Firestore path reference
  plantedDate?: number;
  customNotes?: string;
}
