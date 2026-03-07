'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/authContext';
import { loadCrops, saveUserSelectedCrop, saveUserProfile } from '@/lib/firebaseHelpers';
import { Crop, UserSelectedCrop } from '@/types';

export default function SelectCropPage() {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [selectedCropId, setSelectedCropId] = useState('');
  const [plantedDate, setPlantedDate] = useState('');
  const [customNotes, setCustomNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [cropsLoading, setCropsLoading] = useState(true);
  const [error, setError] = useState('');
  const { currentUser } = useAuth();
  const router = useRouter();

  // Load available crops
  useEffect(() => {
    const fetchCrops = async () => {
      try {
        setCropsLoading(true);
        const cropsList = await loadCrops();
        setCrops(cropsList);
        setCropsLoading(false);
      } catch {
        setError('Failed to load crops. Please try again.');
        setCropsLoading(false);
      }
    };

    fetchCrops();
  }, []);

  // Redirect if not authenticated
  useEffect(() => {
    if (!currentUser) {
      router.push('/auth/signup');
    }
  }, [currentUser, router]);

  const handleSelectCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!selectedCropId) {
        setError('Please select a crop');
        setLoading(false);
        return;
      }

      if (!currentUser) {
        setError('User not authenticated');
        setLoading(false);
        return;
      }

      // Save selected crop
      const selectedCrop: UserSelectedCrop = {
        cropId: selectedCropId,
        cropRef: `crops/${selectedCropId}`,
        plantedDate: plantedDate ? new Date(plantedDate).getTime() : undefined,
        customNotes: customNotes || undefined,
      };

      await saveUserSelectedCrop(currentUser.uid, selectedCrop);

      // Mark onboarding as completed
      await saveUserProfile(currentUser.uid, {
        onboardingCompleted: true,
      });

      // Redirect to dashboard
      router.push('/');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to select crop';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (cropsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
        <div className="text-center">
          <p className="text-gray-600">Loading crops...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-lg">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Select Your Crop</h1>
          <p className="text-gray-600 text-sm">Step 2 of 2: Tell us what you&apos;re growing</p>
        </div>

        {error && <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">{error}</div>}

        <form onSubmit={handleSelectCrop} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Crop</label>
            {crops.length > 0 ? (
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                disabled={loading}
              >
                <option value="">-- Select a crop --</option>
                {crops.map((crop) => (
                  <option key={crop.cropId} value={crop.cropId}>
                    {crop.name}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-sm text-red-600">No crops available. Please contact support.</p>
            )}
          </div>

          {selectedCropId && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Planting Date (Optional)</label>
                <input
                  type="date"
                  value={plantedDate}
                  onChange={(e) => setPlantedDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  disabled={loading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                  placeholder="Any special notes about your crop..."
                  rows={3}
                  disabled={loading}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading || !selectedCropId}
            className="w-full py-2 px-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors"
          >
            {loading ? 'Completing setup...' : 'Complete Setup'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          <p>You can change your crop selection anytime in settings</p>
        </div>
      </div>
    </div>
  );
}
