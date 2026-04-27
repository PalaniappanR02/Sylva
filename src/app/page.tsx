'use client';

import { useState, useEffect } from 'react';
import { Leaf, Sprout, ShieldCheck, TreeDeciduous, Loader2 } from 'lucide-react';
import { ImageInput } from '@/components/ImageInput';
import { PlantResult } from '@/components/PlantResult';
import { RecentScans } from '@/components/RecentScans';
import { identifyPlantFromImage } from '@/ai/flows/identify-plant-from-image';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useUser, useFirestore, useCollection, useMemoFirebase, addDocumentNonBlocking } from '@/firebase';
import { signInAnonymously } from 'firebase/auth';
import { collection, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';

export default function Home() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentResult, setCurrentResult] = useState<any | null>(null);
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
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
      limit(12)
    );
  }, [db, user?.uid]);

  const { data: history } = useCollection(scansQuery);

  const handleIdentification = async (dataUri: string) => {
    if (!user || !db) {
      toast({
        variant: "destructive",
        title: "Session Initializing",
        description: "Please wait a moment while we set up your secure session.",
      });
      return;
    }

    setIsProcessing(true);
    setCurrentResult(null);

    try {
      const result = await identifyPlantFromImage({ photoDataUri: dataUri });
      
      if (!result.isPlant) {
        toast({
          variant: "destructive",
          title: "Identification Failed",
          description: result.description || "The photo doesn't appear to contain a plant. Please try a clearer angle.",
        });
        setIsProcessing(false);
        return;
      }

      const scanData = {
        userId: user.uid,
        imageUrl: dataUri,
        commonName: result.commonName,
        scientificName: result.scientificName,
        conservationStatus: result.conservationStatus,
        description: result.description,
        timestamp: serverTimestamp(),
      };

      const userScansRef = collection(db, "users", user.uid, "plantScans");
      addDocumentNonBlocking(userScansRef, scanData);
      
      setCurrentResult({
        ...scanData,
        photoUrl: dataUri
      });
      
      toast({
        title: "Success!",
        description: `${result.commonName} added to your herbarium.`,
      });
    } catch (error: any) {
      console.error("Handle Identification Error:", error);
      toast({
        variant: "destructive",
        title: "Service Unavailable",
        description: "The AI service is currently busy or unreachable. Please try again in a moment.",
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
          Your personal digital herbarium. Discover local flora and contribute to SDG 15 biodiversity awareness.
        </p>
      </header>

      <section className="flex flex-col items-center space-y-8">
        <ImageInput 
          onImageSelected={handleIdentification} 
          isProcessing={isProcessing} 
        />
        
        {currentResult && (
          <div className="w-full max-w-4xl pt-8">
            <PlantResult result={currentResult} />
          </div>
        )}
      </section>

      {!currentResult && !isProcessing && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-12">
          {[
            { icon: Sprout, label: "AI Analysis", desc: "Instantly identify plant species with Gemini 1.5 Flash vision." },
            { icon: ShieldCheck, label: "SDG 15", desc: "Learn about conservation status and species vulnerability." },
            { icon: Leaf, label: "Forest Vault", desc: "Keep a persistent history of every botanical discovery." }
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
        <RecentScans scans={(history || []).map(s => ({ 
          ...s, 
          photoUrl: s.imageUrl,
          timestamp: s.timestamp?.toMillis?.() || Date.now()
        }))} />
      </footer>
    </main>
  );
}
