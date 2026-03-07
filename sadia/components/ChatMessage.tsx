'use client';

import React, { useState } from 'react';
import { Copy, CheckCircle2, AlertCircle } from 'lucide-react';
import { ChatMessage as ChatMessageType } from '@/types';
import { formatTimestamp } from '@/lib/chatUtils';
import { cn } from '@/lib/utils';

interface ChatMessageProps {
  message: ChatMessageType;
  onCopy?: (content: string) => void;
}

export function ChatMessage({ message, onCopy }: ChatMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      onCopy?.(message.content);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy message:', error);
    }
  };

  const isAssistant = message.role === 'assistant';
  const isError = !!message.error;

  return (
    <div className={`flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div
        className={cn(
          'max-w-[80%] p-3 rounded-2xl group',
          isError
            ? 'bg-red-50 border border-red-200'
            : isAssistant
              ? 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm'
              : 'bg-green-600 text-white rounded-br-sm'
        )}
      >
        {isError && message.error ? (
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-800">{message.error.message}</p>
                {message.error.suggestion && <p className="text-xs text-red-700 mt-1">{message.error.suggestion}</p>}
                {message.error.code && <p className="text-xs text-red-600 opacity-60 mt-1">Code: {message.error.code}</p>}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <p className="text-sm whitespace-pre-wrap flex-1">{message.content}</p>
            {isAssistant && (
              <button
                onClick={handleCopy}
                className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 p-1 hover:bg-gray-100 rounded ml-2"
                aria-label="Copy message"
                title="Copy to clipboard"
              >
                {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4 text-gray-500" />}
              </button>
            )}
          </div>
        )}

        {/* Timestamp */}
        <div className={cn('text-xs mt-2 opacity-60', isError ? 'text-red-700' : isAssistant ? 'text-gray-500' : 'text-green-100')}>
          {formatTimestamp(message.timestamp)}
        </div>
      </div>
    </div>
  );
}
