
'use client';

import React from 'react';
import { History, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { type PlantScan } from '@/app/actions/scans';
import { format } from 'date-fns';

interface RecentScansProps {
  scans: PlantScan[];
}

export const RecentScans: React.FC<RecentScansProps> = ({ scans }) => {
  if (scans.length === 0) return null;

  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center space-x-2">
          <History className="w-5 h-5 text-accent" />
          <h2 className="text-xl font-semibold tracking-tight">Forest History</h2>
        </div>
        <span className="text-sm text-muted-foreground">{scans.length} discoveries</span>
      </div>

      <ScrollArea className="w-full whitespace-nowrap pb-4">
        <div className="flex w-max space-x-4 px-2">
          {scans.map((scan) => (
            <Card key={scan.id} className="glass-dark w-[240px] border-white/5 overflow-hidden group cursor-pointer hover:border-accent/30 transition-all duration-300">
              <div className="relative aspect-[3/4] overflow-hidden">
                <img 
                  src={scan.photoUrl} 
                  alt={scan.commonName} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <h3 className="font-bold text-lg leading-tight truncate">{scan.commonName}</h3>
                  <div className="flex items-center text-[10px] text-white/60 mt-1">
                    <Calendar className="w-3 h-3 mr-1" />
                    {format(scan.timestamp, 'MMM d, yyyy')}
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
};
