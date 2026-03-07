'use client';

import { database } from '@/lib/firebase';
import { ref, push, query, limitToLast, onValue, remove } from 'firebase/database';
import { ChatMessage } from '@/types';

const CHAT_HISTORY_LIMIT = 50;
const CHAT_BASE_PATH = 'chats';

/**
 * Save a single chat message to Firebase
 */
export async function saveChatToFirebase(userId: string, message: ChatMessage): Promise<void> {
  try {
    if (!database) {
      console.warn('Firebase database not initialized');
      return;
    }
    const chatRef = ref(database, `${CHAT_BASE_PATH}/${userId}`);
    const messageToSave = {
      ...message,
      saved_at: Date.now(),
    };
    await push(chatRef, messageToSave);
  } catch (error) {
    console.error('Failed to save message to Firebase:', error);
    // Don't throw - let app continue even if Firebase fails
  }
}

/**
 * Load chat history from Firebase (last N messages)
 */
export async function loadChatHistory(userId: string): Promise<ChatMessage[]> {
  return new Promise((resolve) => {
    try {
      if (!database) {
        console.warn('Firebase database not initialized');
        resolve([]);
        return;
      }
      const chatRef = ref(database, `${CHAT_BASE_PATH}/${userId}`);
      const chatQuery = query(chatRef, limitToLast(CHAT_HISTORY_LIMIT));

      onValue(
        chatQuery,
        (snapshot) => {
          const messages: ChatMessage[] = [];
          snapshot.forEach((childSnapshot) => {
            const msg = childSnapshot.val();
            if (msg && msg.role && msg.content) {
              messages.push({
                id: childSnapshot.key || msg.id || '',
                role: msg.role,
                content: msg.content,
                timestamp: msg.timestamp || msg.saved_at || Date.now(),
                error: msg.error,
              });
            }
          });
          // Sort by timestamp ascending
          messages.sort((a, b) => a.timestamp - b.timestamp);
          resolve(messages);
        },
        (error) => {
          console.error('Failed to load chat history:', error);
          resolve([]);
        }
      );
    } catch (error) {
      console.error('Failed to load chat history:', error);
      resolve([]);
    }
  });
}

/**
 * Remove older messages from Firebase to manage storage
 * Keeps only the most recent messages within the limit
 */
export async function trimChatHistory(userId: string, keepLast: number = CHAT_HISTORY_LIMIT): Promise<void> {
  try {
    if (!database) {
      console.warn('Firebase database not initialized');
      return;
    }
    const chatRef = ref(database, `${CHAT_BASE_PATH}/${userId}`);

    onValue(
      chatRef,
      (snapshot) => {
        const messages: Array<{ key: string; timestamp: number }> = [];
        snapshot.forEach((childSnapshot) => {
          const msg = childSnapshot.val();
          messages.push({
            key: childSnapshot.key || '',
            timestamp: msg.timestamp || msg.saved_at || 0,
          });
        });

        // Sort by timestamp descending (newest first)
        messages.sort((a, b) => b.timestamp - a.timestamp);

        // Remove messages beyond the keep limit
        if (messages.length > keepLast) {
          const toRemove = messages.slice(keepLast);
          toRemove.forEach((msg) => {
            if (database) {
              const msgRef = ref(database, `${CHAT_BASE_PATH}/${userId}/${msg.key}`);
              remove(msgRef).catch((error) => {
                console.error('Failed to delete old message:', error);
              });
            }
          });
        }
      },
      (error) => {
        console.error('Failed to trim chat history:', error);
      }
    );
  } catch (error) {
    console.error('Failed to trim chat history:', error);
  }
}

/**
 * Clear entire chat history for a user (use with caution!)
 */
export async function clearChatHistory(userId: string): Promise<void> {
  try {
    if (!database) {
      console.warn('Firebase database not initialized');
      return;
    }
    const chatRef = ref(database, `${CHAT_BASE_PATH}/${userId}`);
    await remove(chatRef);
  } catch (error) {
    console.error('Failed to clear chat history:', error);
  }
}

/**
 * Subscribe to real-time chat updates
 * Returns an unsubscribe function
 */
export function subscribeToChatUpdates(
  userId: string,
  onUpdate: (messages: ChatMessage[]) => void
): () => void {
  if (!database) {
    console.warn('Firebase database not initialized');
    return () => {};
  }
  const chatRef = ref(database, `${CHAT_BASE_PATH}/${userId}`);
  const chatQuery = query(chatRef, limitToLast(CHAT_HISTORY_LIMIT));

  return onValue(
    chatQuery,
    (snapshot) => {
      const messages: ChatMessage[] = [];
      snapshot.forEach((childSnapshot) => {
        const msg = childSnapshot.val();
        if (msg && msg.role && msg.content) {
          messages.push({
            id: childSnapshot.key || msg.id || '',
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp || msg.saved_at || Date.now(),
            error: msg.error,
          });
        }
      });
      // Sort by timestamp ascending
      messages.sort((a, b) => a.timestamp - b.timestamp);
      onUpdate(messages);
    },
    (error) => {
      console.error('Failed to subscribe to chat updates:', error);
    }
  );
}
