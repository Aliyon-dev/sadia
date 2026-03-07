import { SensorData, QuickAction, ChatErrorType } from '@/types';

/**
 * Simple debounce implementation without dependencies
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return function debounced(...args: Parameters<T>) {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func(...args);
      timeoutId = null;
    }, delay);
  };
}

/**
 * Validate chat input: length, formatting
 */
export function validateChatInput(text: string): { valid: boolean; error?: string } {
  if (!text) {
    return { valid: false, error: 'Message cannot be empty' };
  }

  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Message cannot be empty or only whitespace' };
  }

  if (trimmed.length > 1000) {
    return { valid: false, error: `Message is too long (${trimmed.length}/1000 characters)` };
  }

  return { valid: true };
}

/**
 * Get human-readable freshness indicator for sensor data
 */
export function getDataFreshness(
  timestamp: number | null | undefined
): { label: string; status: 'live' | 'warning' | 'stale' } {
  if (!timestamp) {
    return { label: 'No data', status: 'stale' };
  }

  const now = Date.now();
  const ageMs = now - timestamp;
  const ageMinutes = Math.floor(ageMs / 60000);

  if (ageMinutes === 0) {
    return { label: 'Just now ✓', status: 'live' };
  } else if (ageMinutes < 5) {
    return { label: `${ageMinutes} min ago ✓`, status: 'live' };
  } else if (ageMinutes < 10) {
    return { label: `${ageMinutes} mins ago ⚠`, status: 'warning' };
  } else {
    return { label: `${ageMinutes} mins ago ✗`, status: 'stale' };
  }
}

/**
 * Generate contextual quick action suggestions based on farm metrics
 */
export function generateQuickActions(sensorData: SensorData | null): QuickAction[] {
  const actions: QuickAction[] = [];

  if (!sensorData) {
    // Default actions when no data
    return [
      { id: 'status', label: 'Farm Status', prompt: 'What is the current status of my farm?' },
      { id: 'health', label: 'Crop Health', prompt: 'How is my crop health right now?' },
      { id: 'summary', label: 'Daily Summary', prompt: 'Give me a summary of today' },
      { id: 'tips', label: 'Care Tips', prompt: 'What are the best care tips for my farm?' },
    ];
  }

  // Moisture-based suggestions
  if (sensorData.moisture < 30) {
    actions.push({
      id: 'water-low',
      label: 'Why is moisture low?',
      prompt: `My soil moisture is at ${sensorData.moisture}%. Why is it low and what should I do?`,
    });
  } else if (sensorData.moisture > 70) {
    actions.push({
      id: 'water-high',
      label: 'Moisture too high?',
      prompt: `My soil moisture is at ${sensorData.moisture}%. Is this too high? What are the risks?`,
    });
  }

  // Temperature-based suggestions
  if (sensorData.temperature > 30) {
    actions.push({
      id: 'heat-stress',
      label: 'Heat Stress',
      prompt: `Temperature is ${sensorData.temperature}°C. Is my crop experiencing heat stress?`,
    });
  }

  // pH-based suggestions
  if (sensorData.ph < 6.0 || sensorData.ph > 8.0) {
    actions.push({
      id: 'ph-issue',
      label: 'pH Adjustment',
      prompt: `My soil pH is ${sensorData.ph}. Is this appropriate for my crops and how can I adjust it?`,
    });
  }

  // Nutrient-based suggestions
  if (sensorData.nitrogen < 20) {
    actions.push({
      id: 'nitrogen-low',
      label: 'Nitrogen Deficiency',
      prompt: `Nitrogen level is ${sensorData.nitrogen} ppm. What can I do about it?`,
    });
  }

  // Add general actions if we have space
  if (actions.length < 4) {
    actions.push({
      id: 'status',
      label: 'Farm Status',
      prompt: 'What is the current status of my farm?',
    });
  }

  if (actions.length < 4) {
    actions.push({
      id: 'recommendations',
      label: 'Recommendations',
      prompt: 'Based on current metrics, what do you recommend?',
    });
  }

  // Return max 4 actions
  return actions.slice(0, 4);
}

/**
 * Parse error response and provide user-friendly message
 */
export function parseErrorResponse(error: unknown): { type: ChatErrorType; message: string; suggestion: string } {
  // Handle network errors
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return {
      type: ChatErrorType.NETWORK_ERROR,
      message: 'Connection lost. Unable to reach the server.',
      suggestion: 'Check your internet connection and try again.',
    };
  }

  // Handle timeout
  if (error instanceof Error && error.message.includes('timeout')) {
    return {
      type: ChatErrorType.TIMEOUT,
      message: 'Request took too long to complete.',
      suggestion: 'Try sending a shorter message or wait a moment and try again.',
    };
  }

  // Generic error handler
  if (error instanceof Error) {
    return {
      type: ChatErrorType.UNKNOWN,
      message: error.message || 'An unexpected error occurred.',
      suggestion: 'Please try again or contact support if the problem persists.',
    };
  }

  return {
    type: ChatErrorType.UNKNOWN,
    message: 'An unexpected error occurred.',
    suggestion: 'Please try again or contact support if the problem persists.',
  };
}

/**
 * Store chat messages to localStorage
 */
export function storeChatLocally(sessionId: string, messages: Array<{ role: string; content: string; timestamp: number }>): void {
  try {
    const storageKey = `chat_session_${sessionId}`;
    const data = {
      sessionId,
      messages,
      savedAt: Date.now(),
    };
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch (error) {
    console.warn('Failed to store chat locally:', error);
  }
}

/**
 * Retrieve chat history from localStorage
 */
export function retrieveChatLocally(sessionId: string): Array<{ role: string; content: string; timestamp: number }> | null {
  try {
    const storageKey = `chat_session_${sessionId}`;
    const data = localStorage.getItem(storageKey);
    if (data) {
      const parsed = JSON.parse(data);
      return parsed.messages || null;
    }
  } catch (error) {
    console.warn('Failed to retrieve chat from localStorage:', error);
  }
  return null;
}

/**
 * Clear old chat sessions from localStorage (sessions older than days specified)
 */
export function clearOldChatSessions(daysOld: number = 7): void {
  try {
    const now = Date.now();
    const maxAge = daysOld * 24 * 60 * 60 * 1000;
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('chat_session_')) {
        const data = localStorage.getItem(key);
        if (data) {
          const parsed = JSON.parse(data);
          if (now - parsed.savedAt > maxAge) {
            keysToRemove.push(key);
          }
        }
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));
  } catch (error) {
    console.warn('Failed to clear old chat sessions:', error);
  }
}

/**
 * Generate a unique session ID
 */
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Format timestamp to human-readable string
 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/**
 * Generate error code from error type
 */
export function getErrorCode(errorType: ChatErrorType): string {
  const codes: Record<ChatErrorType, string> = {
    [ChatErrorType.NETWORK_ERROR]: 'ERR_NETWORK_001',
    [ChatErrorType.API_ERROR]: 'ERR_API_001',
    [ChatErrorType.VALIDATION_ERROR]: 'ERR_VALIDATION_001',
    [ChatErrorType.RATE_LIMIT]: 'ERR_RATE_001',
    [ChatErrorType.TIMEOUT]: 'ERR_TIMEOUT_001',
    [ChatErrorType.UNKNOWN]: 'ERR_UNKNOWN_001',
  };
  return codes[errorType];
}
