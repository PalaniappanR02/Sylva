
'use client';

import { useState, useEffect } from 'react';
import { Leaf, Sprout, ShieldCheck, TreeDeciduous, Loader2 } from 'lucide-react';
import { ImageInput } from '@/components/ImageInput';
import { PlantResult } from '@/components/PlantResult';
import { RecentScans } from '@/components/RecentScans';
import { identifyPlantFromImage } from '@/ai/flows/identify-plant-from-image';
import { saveScan, getRecentScans, type PlantScan } from '@/app/actions/scans';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentResult, setCurrentResult] = useState<PlantScan | null>(null);
  const [history, setHistory] = useState<PlantScan[]>([]);
  const { toast } = useToast();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();

  // Handle anonymous sign-in on mount if not already signed in
  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      signInAnonymously(auth).catch(err => {
        console.error("Auth error:", err);
      });
    }
  }, [user, isUserLoading, auth]);

  // Load history when user is available
  useEffect(() => {
    if (user) {
      loadHistory(user.uid);
    }
  }, [user]);

  const loadHistory = async (uid: string) => {
    const scans = await getRecentScans(uid);
    setHistory(scans);
  };

  const handleIdentification = async (dataUri: string) => {
    if (!user) {
      toast({
        variant: "destructive",
        title: "Authentication Required",
        description: "Please wait while we set up your session.",
      });
      return;
    }

    setIsProcessing(true);
    try {
      const result = await identifyPlantFromImage({ photoDataUri: dataUri });
      
      const scanData = {
        imageUrl: dataUri,
        commonName: result.commonName,
        scientificName: result.scientificName,
        conservationStatus: result.conservationStatus,
      };

      const saveResponse = await saveScan(user.uid, scanData);
      
      const newScan: PlantScan = {
        ...scanData,
        userId: user.uid,
        id: saveResponse.id,
        timestamp: Date.now(),
      };

      setCurrentResult(newScan);
      setHistory(prev => [newScan, ...prev]);
      
      toast({
        title: "Plant Identified!",
        description: `Successfully cataloged ${result.commonName}.`,
      });
    } catch (error) {
      console.error("Identification failed:", error);
      toast({
        variant: "destructive",
        title: "Identification Failed",
        description: "There was an error analyzing the plant image. Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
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
          A digital herbarium powered by AI. Discover the flora around you and contribute to sustainable awareness.
        </p>
      </header>

      <section className="flex flex-col items-center space-y-8">
        <ImageInput 
          onImageSelected={handleIdentification} 
          isProcessing={isProcessing} 
        />
        
        {currentResult && (
          <div className="w-full max-w-4xl pt-8">
            <PlantResult result={{
              ...currentResult,
              photoUrl: currentResult.imageUrl
            }} />
          </div>
        )}
      </section>

      {!currentResult && !isProcessing && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
          {[
            { icon: Sprout, label: "AI Analysis", desc: "Instantly identify thousands of plant species with Gemini Vision." },
            { icon: ShieldCheck, label: "Conservation", desc: "Learn about SDG 15 (Life on Land) and species vulnerability." },
            { icon: Leaf, label: "Forest Vault", desc: "Keep a persistent history of every discovery you make." }
          ].map((feature, i) => (
            <div key={i} className="glass-dark p-6 rounded-2xl border-white/5 space-y-3">
              <feature.icon className="w-8 h-8 text-accent" />
              <h3 className="text-lg font-bold">{feature.label}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </section>
      )}

      <footer className="mt-auto pt-16">
        <RecentScans scans={history.map(s => ({ ...s, photoUrl: s.imageUrl }))} />
      </footer>
    </main>
  );
}
