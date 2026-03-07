'use client';

import React from 'react';
import { QuickAction } from '@/types';

interface QuickActionsBarProps {
  actions: QuickAction[];
  onActionClick: (action: QuickAction) => void;
  disabled?: boolean;
}

export function QuickActionsBar({ actions, onActionClick, disabled = false }: QuickActionsBarProps) {
  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2 mb-3">
      {actions.slice(0, 4).map((action) => (
        <button
          key={action.id}
          onClick={() => onActionClick(action)}
          disabled={disabled}
          className="px-3 py-1 text-xs font-medium bg-green-50 text-green-700 border border-green-200 rounded-full hover:bg-green-100 hover:border-green-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          aria-label={`Quick action: ${action.label}`}
          title={action.label}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
