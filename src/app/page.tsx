
'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { TreeDeciduous, Loader2, Map as MapIcon, Grid, Sprout, ShieldCheck } from 'lucide-react';
import { ImageInput } from '@/components/ImageInput';
import { PlantResult } from '@/components/PlantResult';
import { RecentScans } from '@/components/RecentScans';
import { identifyPlantFromImage, IdentifyPlantFromImageOutput } from '@/ai/flows/identify-plant-from-image';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking, useStorage } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { collection, query, orderBy, limit, serverTimestamp, FieldValue } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { Button } from '@/components/ui/button';

const BioMap = dynamic(() => import('@/components/BioMap'), { 
  ssr: false,
  loading: () => <div className="h-[400px] w-full glass-dark flex items-center justify-center rounded-2xl"><Loader2 className="animate-spin text-primary" /></div>
});

export type PlantResultData = IdentifyPlantFromImageOutput & { 
  photoUrl: string; 
  latitude?: number; 
  longitude?: number; 
  locationName?: string; 
};

export interface PlantScan extends IdentifyPlantFromImageOutput {
  id?: string;
  userId: string;
  imageUrl: string;
  timestamp: FieldValue;
  latitude?: number;
  longitude?: number;
  locationName?: string;
}

const PRESET_FLORA: PlantResultData[] = [
  {
    isPlant: true,
    commonName: "Neem",
    scientificName: "Azadirachta indica",
    conservationStatus: "Least Concern",
    description: "A fast-growing evergreen tree known for its medicinal properties and pest-resistant qualities. Essential for ecosystem health in dry regions.",
    photoUrl: "/presets/neem.png"
  },
  {
    isPlant: true,
    commonName: "Hibiscus",
    scientificName: "Hibiscus rosa-sinensis",
    conservationStatus: "Vulnerable in Wild",
    description: "A vibrant flowering shrub that supports diverse pollinators. Its presence indicates a healthy, biodiverse urban garden environment.",
    photoUrl: "/presets/hibiscus.png"
  },
  {
    isPlant: true,
    commonName: "Banyan",
    scientificName: "Ficus benghalensis",
    conservationStatus: "Least Concern",
    description: "The national tree of India, known for its extensive aerial roots. It provides vast canopy cover and is a keystone species for avian life.",
    photoUrl: "/presets/banyan.png"
  }
];

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentResult, setCurrentResult] = useState<PlantResultData | null>(null);
  const [viewMode, setViewMode] = useState<'gallery' | 'map'>('gallery');
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const storage = useStorage();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      signInAnonymously(auth).catch((err) => console.error("Anonymous Sign-in failed", err));
    }
  }, [user, isUserLoading, auth]);

  const scansQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'users', user.uid, 'plantScans'),
      orderBy('timestamp', 'desc'),
      limit(24)
    );
  }, [db, user?.uid]);

  const { data: history } = useCollection<PlantScan>(scansQuery);

  const handleIdentification = async (dataUri: string) => {
    if (!user || !db || !storage) return;

    setIsProcessing(true);
    setCurrentResult(null);

    try {
      // 1. Start AI and Upload immediately
      const aiPromise = identifyPlantFromImage({ photoDataUri: dataUri });
      
      const storagePath = `users/${user.uid}/scans/${Date.now()}.jpg`;
      const storageRef = ref(storage, storagePath);
      const uploadPromise = uploadString(storageRef, dataUri, 'data_url').then(snap => getDownloadURL(snap.ref));

      // 2. Start Geolocation in parallel but DON'T block the UI result on it
      const locationPromise = new Promise<{lat?: number, lon?: number}>(async (resolve) => {
        try {
          const pos = await new Promise<GeolocationPosition>((res, rej) => {
            navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000, enableHighAccuracy: true });
          });
          resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        } catch (err) {
          resolve({});
        }
      });

      // 3. Await AI Result FIRST for the fastest user feedback
      const aiResult = await aiPromise;

      // Show result immediately (even if it's not a plant, we display the finding)
      setCurrentResult({
        ...aiResult,
        photoUrl: dataUri,
        locationName: "Detecting location...",
      });

      if (!aiResult.isPlant) {
        setIsProcessing(false);
        return;
      }

      // 4. Await remaining data in background (Upload and Geolocation)
      // Wrap upload in a catch to ensure analysis succeeds even if storage fails
      const safeUploadPromise = uploadPromise.catch(err => {
        console.warn("Storage upload failed, using local fallback:", err);
        return dataUri; 
      });

      const [imageUrl, locResult] = await Promise.all([
        safeUploadPromise,
        locationPromise
      ]);

      // Fetch location name
      let locationName = "Local Discovery";
      if (locResult.lat && locResult.lon) {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${locResult.lat}&lon=${locResult.lon}&format=json`, {
            headers: { 'User-Agent': 'Sylva-App' }
          });
          const data = await res.json();
          locationName = data?.address?.suburb || data?.address?.city || data?.address?.town || "Local Discovery";
        } catch (e) {}
      }
      
      const scanData: PlantScan = {
        ...aiResult,
        userId: user.uid,
        imageUrl,
        timestamp: serverTimestamp(),
        latitude: locResult.lat,
        longitude: locResult.lon,
        locationName: locationName,
      };

      const userScansRef = collection(db, "users", user.uid, "plantScans");
      addDocumentNonBlocking(userScansRef, scanData);
      
      // Update UI with final permanent URL and location
      setCurrentResult({
        ...aiResult,
        photoUrl: imageUrl,
        latitude: locResult.lat,
        longitude: locResult.lon,
        locationName: locationName,
      });
      
      toast({
        title: "Discovery Logged!",
        description: `${aiResult.commonName} has been added to your map.`,
      });
    } catch (error: any) {
      console.error("Analysis Error:", error);
      
      const isRetryable = 
        error.status === 503 || 
        error.status === 429 || 
        error.message?.includes('503') || 
        error.message?.includes('429') ||
        error.message?.includes('fetch failed') ||
        error.message?.includes('quota');
      
      toast({
        variant: "destructive",
        title: isRetryable ? "Service at Capacity" : "Analysis Failed",
        description: isRetryable 
          ? "The AI service is currently busy due to high demand. Please try again in 15 seconds." 
          : (error.message || "Something went wrong during botanical analysis."),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Warming up Sylva...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="container mx-auto px-4 py-8 min-h-screen flex flex-col space-y-12 pb-24">
      <header className="flex flex-col items-center text-center space-y-4 pt-8">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-12 h-12 bg-primary flex items-center justify-center rounded-2xl shadow-lg rotate-12">
            <TreeDeciduous className="w-8 h-8 text-white -rotate-12" />
          </div>
          <h1 className="text-5xl font-extrabold tracking-tighter text-white">Sylva</h1>
        </div>
        <p className="text-muted-foreground text-lg max-w-xl">
          Identify species, track biodiversity, and map botanical hotspots.
        </p>
      </header>

      <section className="flex flex-col items-center space-y-8">
        <div className="relative w-full max-w-2xl">
          <ImageInput 
            onImageSelected={handleIdentification} 
            isProcessing={isProcessing} 
          />
          {isProcessing && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center space-y-3 z-50">
              <Loader2 className="w-10 h-10 animate-spin text-primary" />
              <p className="font-bold text-white tracking-widest uppercase text-xs">Botanical Analysis...</p>
            </div>
          )}
        </div>
        
        {currentResult && (
          <div className="w-full max-w-4xl pt-8">
            <PlantResult result={currentResult} />
          </div>
        )}
      </section>

      <div className="flex items-center justify-between border-t border-white/5 pt-12">
        <div className="flex items-center space-x-4">
          <Button 
            variant={viewMode === 'gallery' ? 'default' : 'ghost'} 
            onClick={() => setViewMode('gallery')}
            className="rounded-full"
          >
            <Grid className="w-4 h-4 mr-2" />
            Gallery
          </Button>
          <Button 
            variant={viewMode === 'map' ? 'default' : 'ghost'} 
            onClick={() => setViewMode('map')}
            className="rounded-full"
          >
            <MapIcon className="w-4 h-4 mr-2" />
            BioMap
          </Button>
        </div>
        <span className="text-sm text-muted-foreground">{(history || []).length} Species Found</span>
      </div>

      {viewMode === 'gallery' ? (
        <footer className="mt-auto">
          <RecentScans scans={(history || []).map(s => ({ 
            ...s, 
            photoUrl: s.imageUrl,
            timestamp: (s.timestamp as any)?.toMillis?.() || Date.now()
          }))} />
        </footer>
      ) : (
        <section className="h-[500px] w-full animate-in fade-in duration-700">
          <BioMap scans={(history || []).filter(s => !!s.latitude && !!s.longitude)} />
        </section>
      )}

      {!currentResult && !isProcessing && viewMode === 'gallery' && (
        <div className="space-y-12">
          <section className="pt-8">
            <h2 className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-6 text-center">Try Sample Species</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PRESET_FLORA.map((plant, i) => (
                <button 
                  key={i} 
                  onClick={() => setCurrentResult(plant)}
                  className="group relative overflow-hidden rounded-2xl aspect-[4/3] glass-dark border border-white/5 hover:border-primary/50 transition-all"
                >
                  <img src={plant.photoUrl} alt={plant.commonName} className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6 text-left">
                    <p className="text-xs font-bold text-primary mb-1 uppercase">{plant.scientificName}</p>
                    <h3 className="text-xl font-black text-white">{plant.commonName}</h3>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
            {[
              { icon: Sprout, label: "AI Analysis", desc: "Real-time species identification using Gemini Flash." },
              { icon: ShieldCheck, label: "Biodiversity", desc: "Monitor conservation status and support SDG 15." },
              { icon: MapIcon, label: "Mapping", desc: "Visualize and record species distribution locally." }
            ].map((feature, i) => (
              <div key={i} className="glass-dark p-6 rounded-2xl border-white/5 space-y-3">
                <feature.icon className="w-8 h-8 text-accent" />
                <h3 className="text-lg font-bold">{feature.label}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </section>
        </div>
      )}
    </main>
  );
}
