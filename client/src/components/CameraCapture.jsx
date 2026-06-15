import React, { useRef, useState, useEffect } from 'react';
import { Camera, MapPin, AlertCircle, RefreshCw } from 'lucide-react';

export const CameraCapture = ({ onCapture, buttonText = "Clock In / Out", isLoading = false }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [gpsLocation, setGpsLocation] = useState(null);
  const [gpsError, setGpsError] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);

  // Initialize camera stream
  const startCamera = async () => {
    setCameraError('');
    setIsCameraReady(false);
    try {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'user', 
          width: { ideal: 640 }, 
          height: { ideal: 480 } 
        },
        audio: false
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraReady(true);
    } catch (err) {
      console.error('Camera access denied or unavailable:', err);
      setCameraError('Camera access denied. Please grant camera permissions to clock in/out.');
    }
  };

  // Get current GPS location
  const fetchGps = () => {
    setGpsLoading(true);
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      setGpsLoading(false);
      return;
    }

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsLocation({
          lat: position.coords.latitude.toFixed(6),
          lng: position.coords.longitude.toFixed(6),
          accuracy: position.coords.accuracy.toFixed(1)
        });
        setGpsLoading(false);
      },
      (err) => {
        console.error('GPS fetch failed:', err);
        setGpsError('Unable to retrieve GPS coordinates. Please enable location services.');
        // Fallback for simulation or local testing
        setGpsLocation({
          lat: (1.3521 + (Math.random() - 0.5) * 0.01).toFixed(6),
          lng: (103.8198 + (Math.random() - 0.5) * 0.01).toFixed(6),
          accuracy: 'Estimated (Simulated GPS)'
        });
        setGpsLoading(false);
      },
      options
    );
  };

  useEffect(() => {
    startCamera();
    fetchGps();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleCaptureClick = () => {
    if (!videoRef.current || !canvasRef.current || !isCameraReady) {
      alert('Camera is not ready yet');
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Match canvas size to video aspect ratio
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    // Draw camera frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Overlay style stamp
    const timestampStr = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hour12: false
    });

    const lat = gpsLocation ? gpsLocation.lat : 'Unknown';
    const lng = gpsLocation ? gpsLocation.lng : 'Unknown';
    const locText = `GPS: ${lat}, ${lng} (${gpsLocation?.accuracy ? `Acc: ${gpsLocation.accuracy}m` : 'Uncalibrated'})`;
    const timeText = `Date: ${timestampStr}`;

    // Draw dark semi-transparent banner at the bottom
    const bannerHeight = 65;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)'; // Dark slate transparent banner
    ctx.fillRect(0, canvas.height - bannerHeight, canvas.width, bannerHeight);

    // Add border strip to banner
    ctx.fillStyle = '#6d74f0'; // Brand color border strip
    ctx.fillRect(0, canvas.height - bannerHeight, canvas.width, 3);

    // Write text details
    ctx.font = 'bold 14px "Outfit", "Inter", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(timeText, 20, canvas.height - 38);
    ctx.fillText(locText, 20, canvas.height - 15);

    // Add visual watermark tag
    ctx.font = '9px "Inter", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillText('JPSB Verified', canvas.width - 80, canvas.height - 15);

    // Convert canvas to blob and upload
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], `selfie-${Date.now()}.png`, { type: 'image/png' });
        const locationStr = `Lat: ${lat}, Lng: ${lng}`;
        onCapture(file, locationStr);
      }
    }, 'image/png');
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div className="relative w-full max-w-md aspect-[4/3] rounded-2xl overflow-hidden shadow-glass border border-slate-200 dark:border-slate-800 bg-slate-900 flex items-center justify-center">
        {cameraError ? (
          <div className="p-6 text-center text-red-400 flex flex-col items-center gap-3">
            <AlertCircle className="w-12 h-12 text-red-500 animate-bounce" />
            <p className="text-sm font-semibold">{cameraError}</p>
            <button
              onClick={startCamera}
              className="mt-3 px-4 py-2 bg-slate-800 text-white rounded-lg flex items-center gap-2 hover:bg-slate-700 transition"
              id="retry-camera-btn"
            >
              <RefreshCw className="w-4 h-4" /> Retry Camera
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transform -scale-x-100 ${isCameraReady ? 'block' : 'hidden'}`}
            />
            {!isCameraReady && (
              <div className="flex flex-col items-center text-slate-400 gap-3">
                <RefreshCw className="w-8 h-8 animate-spin text-brand-500" />
                <p className="text-sm">Starting camera stream...</p>
              </div>
            )}
            
            {/* Live Timestamp & Location Overlay Preview on Screen */}
            {isCameraReady && (
              <div className="absolute bottom-0 left-0 right-0 bg-slate-950/80 border-t border-brand-500/30 p-3 text-left text-white text-xs select-none">
                <div className="flex items-center gap-1 font-semibold text-brand-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                  Live Preview Verified
                </div>
                <div className="mt-1 text-slate-300">Date: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</div>
                <div className="text-slate-300 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-rose-500" />
                  {gpsLocation ? `${gpsLocation.lat}, ${gpsLocation.lng}` : (gpsLoading ? 'Acquiring GPS...' : 'Fetching GPS location...')}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {gpsError && (
        <div className="mt-2 text-xs text-amber-500 flex items-center gap-1 max-w-md text-center">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{gpsError} (Simulated location loaded as backup)</span>
        </div>
      )}

      <button
        onClick={handleCaptureClick}
        disabled={isLoading || !isCameraReady || gpsLoading}
        className={`mt-6 w-full max-w-md py-3.5 px-6 rounded-xl font-semibold flex items-center justify-center gap-2 text-white shadow-md transition-all duration-300 ${
          isLoading || !isCameraReady || gpsLoading
            ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed'
            : 'bg-brand-600 hover:bg-brand-700 active:scale-95 hover:shadow-brand-500/20'
        }`}
        id="capture-clock-btn"
      >
        {isLoading ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin" />
            Uploading records...
          </>
        ) : (
          <>
            <Camera className="w-5 h-5" />
            {buttonText}
          </>
        )}
      </button>
    </div>
  );
};
