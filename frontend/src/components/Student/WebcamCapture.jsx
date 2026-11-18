import React, { useEffect, useRef } from 'react';
import { studentApi } from '../../services/api';

/**
 * Background proctor webcam capture.
 * Captures initial baseline snapshot immediately upon exam entry,
 * then updates the live snapshot every 60 seconds.
 * Automatically cleans up media tracks on unmount / submit.
 */
export default function WebcamCapture() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let timerId = null;

    const captureAndUpload = () => {
      if (!alive || !videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState < 2) return; // HAVE_CURRENT_DATA

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!alive || !blob) return;
          studentApi.uploadSnapshot(blob).catch(() => {
            // Non-fatal if upload drops during transient network jitter
          });
        },
        'image/jpeg',
        0.75
      );
    };

    const initWebcam = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320 },
            height: { ideal: 240 },
            facingMode: 'user',
          },
          audio: false,
        });

        if (!alive) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            if (!alive) return;
            videoRef.current.play().catch(() => {});
            // Baseline snapshot captured right when camera stream is ready
            setTimeout(captureAndUpload, 1000);
          };
        }

        // Periodic snapshot every 60 seconds
        timerId = setInterval(captureAndUpload, 60000);
      } catch (err) {
        // If camera is missing, disabled, or blocked by local OS policy, do not break exam IDE
        console.warn('[WebcamProctor] Webcam initialization notice:', err?.message || err);
      }
    };

    initWebcam();

    return () => {
      alive = false;
      if (timerId) clearInterval(timerId);
      if (streamRef.current) {
        try {
          streamRef.current.getTracks().forEach((t) => t.stop());
        } catch { /* ignore */ }
        streamRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ display: 'none' }} aria-hidden="true">
      <video ref={videoRef} playsInline muted autoPlay width="320" height="240" />
      <canvas ref={canvasRef} width="320" height="240" />
    </div>
  );
}
