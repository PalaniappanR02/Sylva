
'use server';

import { db } from "@/lib/firebase";
import { collection, addDoc, query, orderBy, limit, getDocs, Timestamp } from "firebase/firestore";

export type PlantScan = {
  id?: string;
  photoUrl: string;
  commonName: string;
  scientificName: string;
  conservationStatus: string;
  timestamp: number;
};

export async function saveScan(scan: Omit<PlantScan, 'id' | 'timestamp'>) {
  try {
    const docRef = await addDoc(collection(db, "scans"), {
      ...scan,
      timestamp: Timestamp.now(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving scan:", error);
    return { success: false, error: "Failed to save scan to history." };
  }
}

export async function getRecentScans(limitCount: number = 10): Promise<PlantScan[]> {
  try {
    const scansRef = collection(db, "scans");
    const q = query(scansRef, orderBy("timestamp", "desc"), limit(limitCount));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        photoUrl: data.photoUrl,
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
