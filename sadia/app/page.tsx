'use client';

import React, { useEffect, useState } from 'react';
import { database } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import { SensorData, HistoryData } from '@/types';
import { MetricCard } from '@/components/MetricCard';
import { RecommendationPanel } from '@/components/RecommendationPanel';
import { HistoryChart } from '@/components/HistoryChart';
import { Chatbot } from '@/components/Chatbot';
import { Droplets, Thermometer, CloudRain, Clock, Zap, LogOut } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { signOut } from 'firebase/auth';

export default function Dashboard() {
  const { currentUser, userProfile, loading } = useAuth();
  const router = useRouter();
  const [liveData, setLiveData] = useState<SensorData | null>(null);
  const [historyData, setHistoryData] = useState<HistoryData | null>(null);
  const [, setLastUpdated] = useState<string>('');

  useEffect(() => {
    if (!loading && !currentUser) {
      router.push('/auth/login');
    } else if (!loading && currentUser && userProfile && !userProfile.onboardingCompleted) {
      router.push('/onboarding/connect-box');
    }
  }, [loading, currentUser, userProfile, router]);

  useEffect(() => {
    // Only subscribe to database if we are logged in and onboarding is completed
    if (loading || !currentUser || !userProfile?.onboardingCompleted) {
      return;
    }

    if (!database) {
      console.error('Database not initialized. Ensure Firebase environment variables are set.');
      return;
    }

    const liveRef = ref(database, 'sensor');
    const unsubscribeLive = onValue(liveRef, (snapshot) => {
      if (snapshot.exists()) {
        const data: SensorData = snapshot.val();
        setLiveData(data);
        console.log('Live sensor data updated:', data);
        setLastUpdated(formatDistanceToNow(new Date(data.timestamp), { addSuffix: true }));
      }
    });

    const historyRef = ref(database, 'farms/farm1/history');
    const unsubscribeHistory = onValue(historyRef, (snapshot) => {
      if (snapshot.exists()) {
        setHistoryData(snapshot.val());
        console.log('History data updated:', snapshot.val());
      }
    });

    return () => {
      unsubscribeLive();
      unsubscribeHistory();
    };
  }, [loading, currentUser, userProfile]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/auth/login');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  if (loading || !currentUser || !userProfile?.onboardingCompleted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
            <Droplets className="w-6 h-6" />
          </div>
          <p className="text-lg font-medium text-gray-500">Loading your farm...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-green-100">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-green-600 text-white p-2 rounded-lg">
              <Droplets className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900">Sadia</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className={` ${liveData ? 'text-green-600' : 'text-red-600'} flex items-center gap-2 text-md text-gray-500 font-bold`}>
              <Clock className="w-4 h-4" />
              {liveData ? "Connected" : "Disconnected"}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
              title="Log out"
            >
              <LogOut className="w-4 h-4" />
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Farm Overview</h2>
          <p className="text-gray-500 mt-1">Real-time telemetry and intelligent insights for Farm 1.</p>
        </div>

        {liveData ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <MetricCard
                title="Soil Moisture"
                value={liveData.moisture}
                unit="%"
                icon={Droplets}
              />
              <MetricCard
                title="Temperature"
                value={liveData.temperature}
                unit="°C"
                icon={Thermometer}
              />
              <MetricCard
                title="pH"
                value={liveData.ph}
                unit=""
                icon={CloudRain}
              />
                            <MetricCard
                title="Nitrogen"
                value={liveData.nitrogen}
                unit="ppm"
                icon={Zap}
              />
              <MetricCard
                title="Phosphorus"
                value={liveData.phosphorus}
                unit="ppm"
                icon={Zap}
              />
              <MetricCard
                title="Potassium"
                value={liveData.potassium}
                unit="ppm"
                icon={Zap}
              />
            </div>

            <RecommendationPanel
              moisture={liveData.moisture}
              temperature={liveData.temperature}
            />

            <HistoryChart historyData={historyData} />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                <Droplets className="w-6 h-6" />
              </div>
              <p className="text-lg font-medium text-gray-500">Waiting for sensor data...</p>
            </div>
          </div>
        )}
      </main>
      <Chatbot liveData={liveData} historyData={historyData} />
    </div>
  );
}
