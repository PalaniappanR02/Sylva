
'use server';

import { db } from "@/lib/firebase";
import { collection, addDoc, query, orderBy, limit, getDocs, Timestamp, doc } from "firebase/firestore";

export type PlantScan = {
  id?: string;
  userId: string;
  imageUrl: string;
  commonName: string;
  scientificName: string;
  conservationStatus: string;
  timestamp: number;
};

/**
 * Saves a plant scan result to the user's personal history.
 * Follows the path /users/{userId}/plantScans/{id} as defined in rules.
 */
export async function saveScan(userId: string, scan: Omit<PlantScan, 'id' | 'timestamp' | 'userId'>) {
  try {
    if (!userId) throw new Error("User ID is required to save a scan.");

    const userScansRef = collection(db, "users", userId, "plantScans");
    const docRef = await addDoc(userScansRef, {
      ...scan,
      userId,
      timestamp: Timestamp.now(),
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving scan:", error);
    return { success: false, error: "Failed to save scan to history." };
  }
}

/**
 * Fetches recent scans for a specific user.
 */
export async function getRecentScans(userId: string, limitCount: number = 10): Promise<PlantScan[]> {
  try {
    if (!userId) return [];

    const userScansRef = collection(db, "users", userId, "plantScans");
    const q = query(userScansRef, orderBy("timestamp", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        userId: data.userId,
        imageUrl: data.imageUrl,
        commonName: data.commonName,
        scientificName: data.scientificName,
        conservationStatus: data.conservationStatus,
        timestamp: data.timestamp?.toMillis() || Date.now(),
      };
    });
  } catch (error) {
    console.error("Error fetching scans:", error);
    return [];
  }
}
