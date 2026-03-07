'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/authContext';
import { validateBoxSerial, saveUserBox } from '@/lib/firebaseHelpers';
import { Box } from '@/types';

export default function ConnectBoxPage() {
  const [serialNumber, setSerialNumber] = useState('');
  const [boxName, setBoxName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validating, setValidating] = useState(false);
  const { currentUser } = useAuth();
  const router = useRouter();

  // Redirect if not authenticated
  React.useEffect(() => {
    if (!currentUser) {
      router.push('/auth/signup');
    }
  }, [currentUser, router]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setValidating(true);

    try {
      if (!serialNumber.trim()) {
        setError('Please enter a box serial number');
        setLoading(false);
        setValidating(false);
        return;
      }

      if (!boxName.trim()) {
        setError('Please enter a name for your box');
        setLoading(false);
        setValidating(false);
        return;
      }

      // Validate that the box serial exists in the database
      const isValid = await validateBoxSerial(serialNumber.trim());

      if (!isValid) {
        setError('Box serial number not found. Please check and try again.');
        setLoading(false);
        setValidating(false);
        return;
      }

      // Save box to user's Firestore profile
      const box: Box = {
        boxSerialNumber: serialNumber.trim(),
        name: boxName.trim(),
        connectedAt: Date.now(),
        status: 'online',
      };

      if (currentUser) {
        await saveUserBox(currentUser.uid, box);
      }

      // Proceed to crop selection
      router.push('/onboarding/select-crop');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Connection failed';
      setError(errorMessage);
    } finally {
      setLoading(false);
      setValidating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-lg">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Connect Your Box</h1>
          <p className="text-gray-600 text-sm">Step 1 of 2: Enter your device details</p>
        </div>

        {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}

        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Box Serial Number</label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="e.g., BOX-001234"
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">Found on the sticker on your device</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Box Name</label>
            <input
              type="text"
              value={boxName}
              onChange={(e) => setBoxName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="e.g., North Field Box"
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">A friendly name for your device</p>
          </div>

          <button
            type="submit"
            disabled={loading || validating}
            className="w-full py-2 px-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
          >
            {validating ? 'Validating...' : loading ? 'Connecting...' : 'Connect Box'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Make sure your box is powered on and connected to the internet</p>
        </div>
      </div>
    </div>
  );
}
