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

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState<string>('');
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
    setProcessingStep('Locating...');
    setCurrentResult(null);

    try {
      let latitude: number | undefined;
      let longitude: number | undefined;
      let locationName: string | undefined;

      // 1. GEOLOCATION (Reduced timeout for speed)
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { 
            timeout: 3000, // Faster timeout
            enableHighAccuracy: true 
          });
        });
        latitude = pos.coords.latitude;
        longitude = pos.coords.longitude;

        const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`, {
          headers: { 'User-Agent': 'Sylva-Biodiversity-App' }
        });
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          locationName = geoData?.address?.suburb || geoData?.address?.city || geoData?.address?.town || geoData?.display_name || "Local Habitat";
        }
      } catch (err) {
        console.warn("Location error or timeout:", err);
      }

      // 2. AI IDENTIFICATION
      setProcessingStep('Identifying...');
      const result = await identifyPlantFromImage({ photoDataUri: dataUri });
      
      if (!result.isPlant) {
        toast({
          variant: "destructive",
          title: "Not a Plant",
          description: "Gemini couldn't find a botanical species in this photo.",
        });
        setIsProcessing(false);
        setProcessingStep('');
        return;
      }

      // 3. STORAGE UPLOAD
      setProcessingStep('Saving...');
      const storagePath = `users/${user.uid}/scans/${Date.now()}.jpg`;
      const storageRef = ref(storage, storagePath);
      await uploadString(storageRef, dataUri, 'data_url');
      const imageUrl = await getDownloadURL(storageRef);

      // 4. FIRESTORE RECORD
      const scanData: PlantScan = {
        ...result,
        userId: user.uid,
        imageUrl,
        timestamp: serverTimestamp(),
        latitude,
        longitude,
        locationName,
      };

      const userScansRef = collection(db, "users", user.uid, "plantScans");
      addDocumentNonBlocking(userScansRef, scanData);
      
      setCurrentResult({
        ...result,
        photoUrl: imageUrl,
        latitude,
        longitude,
        locationName,
      });
      
      toast({
        title: "Success!",
        description: `${result.commonName} added to your forest discoveries.`,
      });
    } catch (error: any) {
      console.error("Discovery Error:", error);
      toast({
        variant: "destructive",
        title: "Identification Failed",
        description: error.message || "An unexpected error occurred.",
      });
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Initializing Sylva Environment...</p>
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
          Track botanical discoveries and map biodiversity for SDG 15: Life on Land.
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
              <p className="font-bold text-white tracking-widest uppercase text-xs">{processingStep}</p>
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
        <span className="text-sm text-muted-foreground">{(history || []).length} Species Logged</span>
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
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
          {[
            { icon: Sprout, label: "AI Analysis", desc: "Scientific identification using Gemini 1.5 Flash." },
            { icon: ShieldCheck, label: "Conservation", desc: "Real-time monitoring of species conservation status." },
            { icon: MapIcon, label: "Geo-Mapping", desc: "Visualize biodiversity hotspots in your local habitat." }
          ].map((feature, i) => (
            <div key={i} className="glass-dark p-6 rounded-2xl border-white/5 space-y-3">
              <feature.icon className="w-8 h-8 text-accent" />
              <h3 className="text-lg font-bold">{feature.label}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
