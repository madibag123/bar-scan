import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, RefreshCw, Zap, ZapOff, Upload, FileImage, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface ScannerProps {
  onScan: (data: string, format: string) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onScan }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [hasCamera, setHasCamera] = useState<boolean | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerId = 'qr-reader';

  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop();
      }
    };
  }, []);

  const startScanning = async () => {
    setFileError(null);
    let cameraId = activeCameraId;

    try {
      // If we haven't enumerated cameras yet, do it now (triggers permission)
      if (cameras.length === 0) {
        const devices = await Html5Qrcode.getCameras();
        if (devices && devices.length > 0) {
          const mappedCameras = devices.map(d => ({ id: d.id, label: d.label }));
          setCameras(mappedCameras);
          setHasCamera(true);
          cameraId = devices[0].id;
          setActiveCameraId(cameraId);
        } else {
          setHasCamera(false);
          return;
        }
      }

      if (!cameraId) return;

      const html5QrCode = new Html5Qrcode(containerId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        (decodedText, decodedResult) => {
          onScan(decodedText, decodedResult.result.format?.formatName || 'Unknown');
        },
        () => {
          // Failure callback, ignore to avoid noise
        }
      );
      setIsScanning(true);
    } catch (err) {
      console.error('Failed to start scanner:', err);
      setHasCamera(false);
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        setIsScanning(false);
        setTorchOn(false);
      } catch (err) {
        console.error('Failed to stop scanner:', err);
      }
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileError(null);
    setIsProcessingFile(true);

    // If camera is running, stop it first
    if (isScanning) {
      await stopScanning();
    }

    try {
      // Ensure we have an instance
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(containerId);
      }
      
      // scanFile(file, showImage) - setting showImage to false can be more reliable
      // as it doesn't try to render the image in the container which might be hidden or busy
      const result = await scannerRef.current.scanFile(file, false);
      onScan(result, 'Image File');
    } catch (err) {
      console.error('Error scanning file:', err);
      setFileError('Could not find a valid code in this image. Please try a clearer photo.');
    } finally {
      setIsProcessingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleTorch = async () => {
    if (scannerRef.current && isScanning) {
      try {
        const newState = !torchOn;
        await scannerRef.current.applyVideoConstraints({
          // @ts-ignore - torch is not in standard types yet
          advanced: [{ torch: newState }]
        });
        setTorchOn(newState);
      } catch (err) {
        console.warn('Torch not supported on this device');
      }
    }
  };

  const switchCamera = () => {
    if (cameras.length < 2) return;
    const currentIndex = cameras.findIndex(c => c.id === activeCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    setActiveCameraId(cameras[nextIndex].id);
    
    if (isScanning) {
      stopScanning().then(() => startScanning());
    }
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="bg-white rounded-[2.5rem] p-4 shadow-2xl shadow-brand-500/10 border border-slate-100 overflow-hidden">
        <div className="relative aspect-square rounded-[2rem] overflow-hidden bg-slate-900 group">
          <div id={containerId} className="w-full h-full" />
          
          <AnimatePresence>
            {!isScanning && !isProcessingFile && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm z-10 p-6 text-center"
              >
                <div className="flex gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={startScanning}
                    className="bg-brand-500 hover:bg-brand-600 text-white p-6 rounded-full shadow-lg shadow-brand-500/40 transition-colors"
                    title="Start Camera"
                  >
                    <Camera size={32} />
                  </motion.button>
                  
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-slate-700 hover:bg-slate-600 text-white p-6 rounded-full shadow-lg transition-colors"
                    title="Upload Image"
                  >
                    <Upload size={32} />
                  </motion.button>
                </div>
                
                <p className="mt-6 text-white/80 font-medium">
                  {hasCamera === false ? "No camera detected" : "Scan with camera or upload image"}
                </p>
                
                {fileError && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 flex items-center gap-2 text-red-400 text-sm bg-red-400/10 px-4 py-2 rounded-full"
                  >
                    <AlertCircle size={14} />
                    {fileError}
                  </motion.div>
                )}
              </motion.div>
            )}

            {isProcessingFile && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 backdrop-blur-sm z-10"
              >
                <div className="relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-16 h-16 border-4 border-brand-500/30 border-t-brand-500 rounded-full"
                  />
                  <FileImage size={24} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-brand-500" />
                </div>
                <p className="mt-4 text-white/80 font-medium">Processing image...</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Viewfinder Overlay */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none z-20">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-brand-500/50 rounded-3xl">
                <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-brand-500 rounded-tl-xl" />
                <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-brand-500 rounded-tr-xl" />
                <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-brand-500 rounded-bl-xl" />
                <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-brand-500 rounded-br-xl" />
                
                {/* Scanning Line Animation */}
                <motion.div 
                  animate={{ top: ['10%', '90%'] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute left-4 right-4 h-0.5 bg-brand-500 shadow-[0_0_15px_rgba(14,165,233,0.8)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept="image/*"
          className="hidden"
        />

        {/* Controls */}
        <div className="mt-6 flex items-center justify-center gap-4">
          {isScanning ? (
            <>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={stopScanning}
                className="p-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-colors"
                title="Stop Scanning"
              >
                <CameraOff size={24} />
              </motion.button>
              
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={toggleTorch}
                className={cn(
                  "p-4 rounded-2xl transition-all duration-300",
                  torchOn ? "bg-yellow-100 text-yellow-600" : "bg-slate-100 text-slate-600"
                )}
                title="Toggle Flash"
              >
                {torchOn ? <Zap size={24} /> : <ZapOff size={24} />}
              </motion.button>

              {cameras.length > 1 && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={switchCamera}
                  className="p-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-colors"
                  title="Switch Camera"
                >
                  <RefreshCw size={24} />
                </motion.button>
              )}
            </>
          ) : (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-colors font-bold text-sm"
            >
              <Upload size={20} />
              Upload Image
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
};
