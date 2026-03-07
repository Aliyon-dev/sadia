import { firestore, database } from './firebase';
import { doc, getDoc, setDoc, collection, getDocs } from 'firebase/firestore';
import { ref, get, onValue, Unsubscribe } from 'firebase/database';
import { User, Box, Crop, UserSelectedCrop } from '../types';

/**
 * Load user profile from Firestore
 */
export async function loadUserProfile(userId: string): Promise<User | null> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return null;
  }

  try {
    const userDocRef = doc(firestore, 'users', userId);
    const userDocSnap = await getDoc(userDocRef);

    if (userDocSnap.exists()) {
      return userDocSnap.data() as User;
    }
    return null;
  } catch (error) {
    console.error('Error loading user profile:', error);
    return null;
  }
}

/**
 * Create or update user profile in Firestore
 */
export async function saveUserProfile(userId: string, user: Partial<User>): Promise<void> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return;
  }

  try {
    const userDocRef = doc(firestore, 'users', userId);
    await setDoc(userDocRef, user, { merge: true });
  } catch (error) {
    console.error('Error saving user profile:', error);
    throw error;
  }
}

/**
 * Load user's connected box from Firestore
 */
export async function loadUserBox(userId: string): Promise<Box | null> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return null;
  }

  try {
    const boxDocRef = doc(firestore, 'users', userId, 'box', 'metadata');
    const boxDocSnap = await getDoc(boxDocRef);

    if (boxDocSnap.exists()) {
      return boxDocSnap.data() as Box;
    }
    return null;
  } catch (error) {
    console.error('Error loading user box:', error);
    return null;
  }
}

/**
 * Save or update user's box in Firestore
 */
export async function saveUserBox(userId: string, box: Box): Promise<void> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return;
  }

  try {
    const boxDocRef = doc(firestore, 'users', userId, 'box', 'metadata');
    await setDoc(boxDocRef, box, { merge: true });
  } catch (error) {
    console.error('Error saving user box:', error);
    throw error;
  }
}

/**
 * Subscribe to box sensor data in Realtime Database
 */
export function subscribeToBoxSensor(
  boxSerialNumber: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  callback: (data: any) => void
): Unsubscribe | null {
  if (!database) {
    console.error('Database not initialized');
    return null;
  }

  try {
    const boxRef = ref(database, `boxes/${boxSerialNumber}/sensor`);
    return onValue(boxRef, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.val());
      } else {
        console.log('No sensor data found for box:', boxSerialNumber);
      }
    });
  } catch (error) {
    console.error('Error subscribing to box sensor:', error);
    return null;
  }
}

/**
 * Load all available crops from Firestore
 */
export async function loadCrops(): Promise<Crop[]> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return [];
  }

  try {
    const cropsRef = collection(firestore, 'crops');
    const cropsDocs = await getDocs(cropsRef);
    return cropsDocs.docs.map((doc) => ({
      cropId: doc.id,
      ...doc.data(),
    } as Crop));
  } catch (error) {
    console.error('Error loading crops:', error);
    return [];
  }
}

/**
 * Get a single crop by ID
 */
export async function getCropById(cropId: string): Promise<Crop | null> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return null;
  }

  try {
    const cropDocRef = doc(firestore, 'crops', cropId);
    const cropDocSnap = await getDoc(cropDocRef);

    if (cropDocSnap.exists()) {
      return {
        cropId: cropDocSnap.id,
        ...cropDocSnap.data(),
      } as Crop;
    }
    return null;
  } catch (error) {
    console.error('Error loading crop:', error);
    return null;
  }
}

/**
 * Load user's selected crop from Firestore
 */
export async function loadUserSelectedCrop(userId: string): Promise<UserSelectedCrop | null> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return null;
  }

  try {
    const selectedCropDocRef = doc(firestore, 'users', userId, 'selectedCrop', 'current');
    const selectedCropDocSnap = await getDoc(selectedCropDocRef);

    if (selectedCropDocSnap.exists()) {
      return selectedCropDocSnap.data() as UserSelectedCrop;
    }
    return null;
  } catch (error) {
    console.error('Error loading user selected crop:', error);
    return null;
  }
}

/**
 * Save user's selected crop to Firestore
 */
export async function saveUserSelectedCrop(userId: string, selectedCrop: UserSelectedCrop): Promise<void> {
  if (!firestore) {
    console.error('Firestore not initialized');
    return;
  }

  try {
    const selectedCropDocRef = doc(firestore, 'users', userId, 'selectedCrop', 'current');
    await setDoc(selectedCropDocRef, selectedCrop, { merge: true });
  } catch (error) {
    console.error('Error saving user selected crop:', error);
    throw error;
  }
}

/**
 * Validate box serial number by checking if it has sensor data in Realtime DB
 */
export async function validateBoxSerial(boxSerialNumber: string): Promise<boolean> {
  if (!database) {
    console.error('Database not initialized');
    return false;
  }

  try {
    const boxRef = ref(database, `boxes/${boxSerialNumber}/sensor`);
    const snapshot = await get(boxRef);
    return snapshot.exists();
  } catch (error) {
    console.error('Error validating box serial:', error);
    return false;
  }
}
