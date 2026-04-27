
'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, RefreshCw, Leaf, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

interface ImageInputProps {
  onImageSelected: (dataUri: string) => void;
  isProcessing: boolean;
}

export const ImageInput: React.FC<ImageInputProps> = ({ onImageSelected, isProcessing }) => {
  const [mode, setMode] = useState<'idle' | 'webcam' | 'preview'>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resizeAndCompress = (source: HTMLVideoElement | HTMLImageElement): string | null => {
    if (!canvasRef.current) return null;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Use 800 as max dimension for significantly faster uploads (still plenty for Gemini Flash)
    const MAX_DIM = 800;
    let width = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    let height = source instanceof HTMLVideoElement ? source.videoHeight : source.height;

    if (width === 0 || height === 0) return null;

    if (width > height) {
      if (width > MAX_DIM) {
        height *= MAX_DIM / width;
        width = MAX_DIM;
      }
    } else {
      if (height > MAX_DIM) {
        width *= MAX_DIM / height;
        height = MAX_DIM;
      }
    }

    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(source, 0, 0, width, height);
    
    // Quality 0.5 further reduces payload size for faster processing
    return canvas.toDataURL('image/jpeg', 0.5);
  };

  const startWebcam = async () => {
    setMode('webcam');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser environment.");
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setHasCameraPermission(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error("Error accessing webcam:", err);
      setHasCameraPermission(false);
      setMode('idle');
      toast({
        variant: 'destructive',
        title: 'Camera Access Error',
        description: err.message || 'Please enable camera permissions in your browser settings.',
      });
    }
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const dataUri = resizeAndCompress(videoRef.current);
      if (dataUri) {
        setPreviewUrl(dataUri);
        setMode('preview');
        stopWebcam();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const dataUri = resizeAndCompress(img);
          if (dataUri) {
            setPreviewUrl(dataUri);
            setMode('preview');
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const reset = () => {
    stopWebcam();
    setPreviewUrl(null);
    setMode('idle');
  };

  const confirm = () => {
    if (previewUrl) {
      onImageSelected(previewUrl);
    }
  };

  useEffect(() => {
    return () => stopWebcam();
  }, []);

  return (
    <Card className="glass-dark p-6 w-full max-w-2xl mx-auto overflow-hidden">
      <div className="relative aspect-video bg-black/40 rounded-xl overflow-hidden flex items-center justify-center border border-white/5 mb-6">
        <video 
          ref={videoRef} 
          autoPlay 
          muted
          playsInline 
          className={mode === 'webcam' ? "w-full h-full object-cover" : "hidden"}
        />

        {mode === 'idle' && (
          <div className="text-center p-8 space-y-4">
            <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto text-primary">
              <Leaf className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold">Identify a Plant</h3>
            <p className="text-muted-foreground text-sm max-w-xs">Take a photo of leaves or flowers for the best results.</p>
          </div>
        )}

        {mode === 'preview' && previewUrl && (
          <img 
            src={previewUrl} 
            alt="Preview" 
            className="w-full h-full object-contain"
          />
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {hasCameraPermission === false && mode === 'webcam' && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Camera Access Required</AlertTitle>
          <AlertDescription>
            Please allow camera access in your browser to use the identification feature.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-4 justify-center">
        {mode === 'idle' && (
          <>
            <Button 
              onClick={startWebcam} 
              className="bg-primary hover:bg-primary/80 text-white rounded-full px-6"
            >
              <Camera className="w-4 h-4 mr-2" />
              Use Camera
            </Button>
            <Button 
              variant="outline" 
              onClick={() => fileInputRef.current?.click()}
              className="border-primary/50 text-primary hover:bg-primary/10 rounded-full px-6"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Photo
            </Button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileUpload} 
            />
          </>
        )}

        {mode === 'webcam' && (
          <>
            <Button 
              onClick={capturePhoto} 
              className="bg-accent text-accent-foreground hover:bg-accent/80 rounded-full px-8"
            >
              Capture
            </Button>
            <Button 
              variant="ghost" 
              onClick={reset}
              className="text-white/60 hover:text-white"
            >
              Cancel
            </Button>
          </>
        )}

        {mode === 'preview' && (
          <>
            <Button 
              onClick={confirm} 
              disabled={isProcessing}
              className="bg-accent text-accent-foreground hover:bg-accent/80 rounded-full px-8 min-w-[140px]"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Identify Plant'
              )}
            </Button>
            <Button 
              variant="ghost" 
              onClick={reset}
              disabled={isProcessing}
              className="text-white/60 hover:text-white"
            >
              Retake
            </Button>
          </>
        )}
      </div>
    </Card>
  );
};
