
'use client';

import React from 'react';
import { TreeDeciduous, Info, MapPin, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PlantResultProps {
  result: {
    isPlant: boolean;
    commonName: string;
    scientificName: string;
    conservationStatus: string;
    description?: string;
    photoUrl: string;
    locationName?: string;
  };
}

export const PlantResult: React.FC<PlantResultProps> = ({ result }) => {
  return (
    <Card className={`glass-accent overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700 ${result.isPlant ? 'border-accent/20' : 'border-red-500/20'}`}>
      <div className="grid md:grid-cols-2 gap-0">
        <div className="relative aspect-square md:aspect-auto h-full min-h-[350px]">
          <img 
            src={result.photoUrl} 
            alt={result.commonName} 
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 flex flex-col gap-2">
            <Badge className={`${result.isPlant ? 'bg-accent' : 'bg-red-500'} text-white font-bold px-3 py-1 self-start`}>
              {result.isPlant ? 'NEW DISCOVERY' : 'NON-BOTANICAL'}
            </Badge>
            {result.locationName && (
              <div className="flex items-center text-white text-xs font-medium">
                <MapPin className="w-3 h-3 mr-1 text-accent" />
                {result.locationName}
              </div>
            )}
          </div>
        </div>
        
        <CardContent className="p-8 flex flex-col justify-center space-y-6">
          <div className="space-y-2">
            <div className={`flex items-center mb-1 ${result.isPlant ? 'text-accent' : 'text-red-400'}`}>
              <TreeDeciduous className="w-5 h-5 mr-2" />
              <span className="text-xs font-bold uppercase tracking-wider">
                {result.isPlant ? 'Species Identification' : 'Identification Note'}
              </span>
            </div>
            <h2 className="text-4xl font-bold tracking-tight text-white">{result.commonName}</h2>
            {result.isPlant && (
              <p className="text-xl italic text-white/70 font-light">{result.scientificName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {result.isPlant && (
              <div className="glass-dark p-4 rounded-xl border-white/5 flex items-start space-x-4">
                <div className="bg-primary/20 p-2 rounded-lg text-primary shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white/40 uppercase mb-1">Conservation Status (SDG 15)</p>
                  <p className="text-sm text-white/90 leading-relaxed">{result.conservationStatus}</p>
                </div>
              </div>
            )}

            <div className="glass-dark p-4 rounded-xl border-white/5 flex items-start space-x-4">
              <div className={`${result.isPlant ? 'bg-accent/20 text-accent' : 'bg-red-500/20 text-red-400'} p-2 rounded-lg shrink-0`}>
                <Info className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white/40 uppercase mb-1">Description</p>
                <p className="text-sm text-white/80">
                  {result.description}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </div>
    </Card>
  );
};
