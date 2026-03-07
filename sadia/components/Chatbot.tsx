'use client';

import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { SensorData, ChatMessage as ChatMessageType, ChatErrorType, QuickAction, Crop } from '@/types';
import { HistoryData } from '@/types';
import { ChatMessage } from '@/components/ChatMessage';
import { QuickActionsBar } from '@/components/QuickActionsBar';
import { useAuth } from '@/lib/authContext';
import {
  debounce,
  validateChatInput,
  getDataFreshness,
  generateQuickActions,
  parseErrorResponse,
  storeChatLocally,
  retrieveChatLocally,
  generateSessionId,
  getErrorCode,
} from '@/lib/chatUtils';
import { saveChatToFirebase, trimChatHistory } from '@/lib/firebaseChat';

interface ChatbotProps {
  liveData: SensorData | null;
  historyData: HistoryData | null;
  crop?: Crop;
}

export function Chatbot({ liveData, historyData, crop }: ChatbotProps) {
  const { currentUser } = useAuth();
  const userId = currentUser?.uid || 'anonymous';
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageType[]>([
    {
      id: 'intro',
      role: 'assistant',
      content: 'Hello! I am Sadia, your farm assistant. How can I help you today?',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(generateSessionId());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize: restore chat from localStorage
  useEffect(() => {
    const saved = retrieveChatLocally(sessionId);
    if (saved && saved.length > 0) {
      const restoredMessages: ChatMessageType[] = saved.map((msg, idx) => ({
        id: `msg_${idx}`,
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
        timestamp: msg.timestamp,
      }));
      setMessages(restoredMessages);
    }
  }, [sessionId]);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    storeChatLocally(
      sessionId,
      messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp,
      }))
    );
  }, [messages, sessionId]);

  // Debounced form submit
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSubmit = useRef(
    debounce(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (message: any) => {
        handleSubmitInternal(message as string);
      },
      300
    )
  ).current;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');

    // Validate input
    const validation = validateChatInput(userMessage);
    if (!validation.valid) {
      const errorMsg: ChatMessageType = {
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        error: {
          type: ChatErrorType.VALIDATION_ERROR,
          message: validation.error || 'Invalid input',
          code: getErrorCode(ChatErrorType.VALIDATION_ERROR),
        },
      };
      setMessages((prev) => [...prev, errorMsg]);
      return;
    }

    // Add user message
    const userMsg: ChatMessageType = {
      id: `msg_${Date.now()}_user`,
      role: 'user',
      content: userMessage,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    // Save to Firebase
    saveChatToFirebase(userId, userMsg);

    // Debounced submission
    debouncedSubmit(userMessage);
  };

  const handleSubmitInternal = async (userMessage: string) => {
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage,
          context: {
            live: liveData,
            history: historyData ? Object.values(historyData).slice(-10) : null,
            crop: crop ? {
              name: crop.name,
              soilType: crop.soilType,
              preferredMoistureRange: crop.preferredMoistureRange,
              preferredTempRange: crop.preferredTempRange,
            } : null,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle structured error response
        const errorData = data as {
          error?: string;
          errorType?: ChatErrorType;
          errorCode?: string;
          suggestion?: string;
        };
        const errorType = errorData.errorType || ChatErrorType.UNKNOWN;
        const assistantMsg: ChatMessageType = {
          id: `msg_${Date.now()}_error`,
          role: 'assistant',
          content: '',
          timestamp: Date.now(),
          error: {
            type: errorType,
            message: errorData.error || 'An error occurred',
            code: errorData.errorCode || getErrorCode(errorType),
            suggestion: errorData.suggestion,
          },
        };
        setMessages((prev) => [...prev, assistantMsg]);
        saveChatToFirebase(userId, assistantMsg);
        return;
      }

      const assistantMsg: ChatMessageType = {
        id: `msg_${Date.now()}_assistant`,
        role: 'assistant',
        content: data.reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      // Save to Firebase
      saveChatToFirebase(userId, assistantMsg);

      // Trim old messages if conversation is getting long
      if (messages.length > 100) {
        trimChatHistory(userId, 50);
      }
    } catch (error) {
      const { type, message, suggestion } = parseErrorResponse(error);
      const errorMsg: ChatMessageType = {
        id: `msg_${Date.now()}_catch`,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
        error: {
          type,
          message,
          code: getErrorCode(type),
          suggestion,
        },
      };
      setMessages((prev) => [...prev, errorMsg]);
      saveChatToFirebase(userId, errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle quick action click
  const handleQuickAction = (action: QuickAction) => {
    setInput(action.prompt);
    // Focus and submit
    setTimeout(() => {
      inputRef.current?.focus();
      formRef.current?.dispatchEvent(new Event('submit', { bubbles: true }));
    }, 0);
  };

  // Handle Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Get freshness indicator
  const freshness = getDataFreshness(liveData?.timestamp);
  const quickActions = generateQuickActions(liveData);

  const charCount = input.length;
  const charLimit = 1000;
  const charPercentage = (charCount / charLimit) * 100;

  // Closed state - floating button
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 p-4 bg-green-600 text-white rounded-full shadow-lg hover:bg-green-700 transition-colors z-50"
        aria-label="Open chat"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    );
  }

  // Open state - full chat window
  return (
    <div className="fixed bottom-6 right-6 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 flex flex-col overflow-hidden h-[500px] max-h-[80vh]">
      {/* Header */}
      <div className="bg-green-600 p-4 text-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          <div className="flex-1">
            <h3 className="font-semibold">Sadia Assistant</h3>
            <p className="text-xs text-green-100">
              Data: <span className={freshness.status === 'live' ? 'text-green-300' : 'text-yellow-300'}>{freshness.label}</span>
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-green-100 hover:text-white transition-colors p-1 hover:bg-green-700 rounded"
          aria-label="Close chat"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50" role="log" aria-live="polite" aria-label="Chat messages">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} onCopy={() => {}} />
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 p-3 rounded-2xl rounded-bl-sm shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} ref={formRef} className="p-4 bg-white border-t border-gray-200 shrink-0 space-y-3">
        {/* Quick Actions */}
        <QuickActionsBar actions={quickActions} onActionClick={handleQuickAction} disabled={isLoading} />

        {/* Input Field */}
        <div className="space-y-2">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your farm..."
              aria-label="Chat message input"
              className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              disabled={isLoading}
              maxLength={charLimit}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
              className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          {/* Character Count */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-colors ${charPercentage > 90 ? 'bg-red-500' : charPercentage > 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${charPercentage}%` }}
              />
            </div>
            <span className={`text-xs font-medium ${charPercentage > 90 ? 'text-red-600' : charPercentage > 70 ? 'text-yellow-600' : 'text-gray-600'}`}>
              {charCount}/{charLimit}
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
