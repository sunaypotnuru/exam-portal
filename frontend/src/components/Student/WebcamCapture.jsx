import React, { useEffect, useRef } from 'react';
import { studentApi } from '../../services/api';

/**
 * Advanced Anti-Malpractice Proctor Webcam & Audio Analysis Engine.
 *
 * Capabilities:
 *  1. Client-side Real-time Face Tracking:
 *     - Absence detection (head under desk, camera covered): NO_FACE
 *     - Multiple faces detection (unauthorized collaborator in room): MULTIPLE_FACES
 *     - Head pose / gaze deviation detection (looking away from screen): LOOKING_AWAY
 *     - Camera blackout / blocked lens detection (tape or cover): CAMERA_BLOCKED
 *  2. Real-time Audio Proctoring:
 *     - Web Audio API (AudioContext + AnalyserNode) voice activity monitoring
 *     - Human speech / whispering / background discussion detection: AUDIO_ANOMALY
 *  3. Live Photographic Evidence:
 *     - Captures and uploads snapshot evidence to backend immediately upon anomaly detection
 *     - Routine 60-second baseline audit snapshots
 */
export default function WebcamCapture() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    let alive = true;
    let baselineTimerId = null;
    let analysisTimerId = null;
    let audioTimerId = null;

    // Tracking state counters for temporal debouncing
    let absenceTicks = 0;
    let multiFaceTicks = 0;
    let lookingAwayTicks = 0;
    let blackoutTicks = 0;
    let voiceActivityTicks = 0;

    // Throttle timestamps (minimum 14 seconds between duplicate telemetry events)
    const lastReported = {
      NO_FACE: 0,
      MULTIPLE_FACES: 0,
      LOOKING_AWAY: 0,
      CAMERA_BLOCKED: 0,
      AUDIO_ANOMALY: 0,
    };

    /**
     * Captures the current frame and uploads it as evidence, followed by anomaly telemetry.
     */
    const reportAnomalyWithSnapshot = (eventType, details) => {
      const now = Date.now();
      if (now - (lastReported[eventType] || 0) < 14000) return;
      lastReported[eventType] = now;

      if (!videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState < 2) return;

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!alive) return;
          if (blob) {
            studentApi.uploadSnapshot(blob).catch(() => {});
          }
          studentApi.sendTelemetry(eventType, {
            ...details,
            timestamp: new Date().toISOString(),
            has_snapshot_evidence: !!blob,
          }).catch(() => {});
        },
        'image/jpeg',
        0.75
      );
    };

    /**
     * Periodic baseline snapshot upload (immediate upon start and every 60 seconds).
     */
    let hasCapturedBaseline = false;
    let baselineRetryTimerId = null;
    let pollReadyTimerId = null;
    let readyDelayTimerId = null;
    let muteTimerId = null;
    let cleanupAudioUnlock = null;
    const captureBaselineSnapshot = () => {
      if (!alive || !videoRef.current || !canvasRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState < 2) {
        if (baselineRetryTimerId) clearTimeout(baselineRetryTimerId);
        baselineRetryTimerId = setTimeout(captureBaselineSnapshot, 500);
        return;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!alive || !blob) return;
          studentApi.uploadSnapshot(blob)
            .then(() => {
              hasCapturedBaseline = true;
            })
            .catch((err) => {
              console.warn('[WebcamProctor] Snapshot upload error:', err?.message || err);
            });
        },
        'image/jpeg',
        0.80
      );
    };

    /**
     * Performs face and video frame analysis.
     * Uses native window.FaceDetector if available, with intelligent HTML5 canvas pixel fallback.
     */
    let nativeFaceDetector = null;
    if (typeof window !== 'undefined' && 'FaceDetector' in window) {
      try {
        nativeFaceDetector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 5 });
      } catch {
        nativeFaceDetector = null;
      }
    }

    let frameAnalyzing = false;
    const analyzeVideoFrame = async () => {
      if (!alive || frameAnalyzing || !videoRef.current || !canvasRef.current) return;
      frameAnalyzing = true;
      try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video.readyState < 2) return;

      const width = canvas.width;
      const height = canvas.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, width, height);

      // 1. Blackout / Blocked Camera Detection (Luminance & Variance Analysis)
      let imgData = null;
      try {
        imgData = ctx.getImageData(0, 0, width, height);
      } catch {
        return;
      }

      const data = imgData.data;
      let totalLuma = 0;
      let totalLumaSq = 0;
      let skinPixels = 0;
      let sumSkinX = 0;
      let sumSkinY = 0;
      let leftThirdSkin = 0;
      let rightThirdSkin = 0;

      // Sample every 3rd pixel for sub-millisecond execution
      const step = 3;
      let sampledCount = 0;

      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const idx = (y * width + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          totalLuma += luma;
          totalLumaSq += luma * luma;
          sampledCount += 1;

          // YCbCr skin chromaticity detection (tolerant of cool LED / FaceTime HD white balance while rejecting neutral gray/blue)
          const cb = -0.168736 * r - 0.331264 * g + 0.5 * b + 128;
          const cr = 0.5 * r - 0.418688 * g - 0.081312 * b + 128;

          if (cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 && r > g && r > b && (r - g) >= 5 && luma > 25 && luma < 245) {
            skinPixels += 1;
            sumSkinX += x;
            sumSkinY += y;

            if (x < width * 0.32) leftThirdSkin += 1;
            else if (x > width * 0.68) rightThirdSkin += 1;
          }
        }
      }

      const avgLuma = totalLuma / sampledCount;
      const variance = (totalLumaSq / sampledCount) - (avgLuma * avgLuma);
      const stdDev = Math.sqrt(Math.max(0, variance));

      // Camera blocked / blacked out
      if (avgLuma < 10 || stdDev < 3.5) {
        blackoutTicks += 1;
        if (blackoutTicks >= 3) {
          reportAnomalyWithSnapshot('CAMERA_BLOCKED', {
            detail: `Camera lens appears covered or blacked out (avg luma: ${avgLuma.toFixed(1)}, stdDev: ${stdDev.toFixed(1)})`,
            luma: avgLuma,
            std_dev: stdDev,
          });
        }
        return;
      } else {
        blackoutTicks = Math.max(0, blackoutTicks - 1);
      }

      // 2. Face Detection (Native API if available, with Canvas Fallback)
      if (nativeFaceDetector) {
        try {
          const faces = await nativeFaceDetector.detect(canvas);
          if (faces.length === 0) {
            absenceTicks += 1;
            multiFaceTicks = 0;
            lookingAwayTicks = 0;
            if (absenceTicks >= 4) {
              reportAnomalyWithSnapshot('NO_FACE', {
                detail: 'No face detected in camera frame (candidate away or obscured)',
                consecutive_ticks: absenceTicks,
              });
            }
          } else if (faces.length > 1) {
            multiFaceTicks += 1;
            absenceTicks = 0;
            lookingAwayTicks = 0;
            if (multiFaceTicks >= 2) {
              reportAnomalyWithSnapshot('MULTIPLE_FACES', {
                detail: `Multiple faces detected in camera frame (${faces.length} people visible)`,
                faces_count: faces.length,
              });
            }
          } else {
            // Exactly 1 face: check head pose & centroid deviation
            absenceTicks = Math.max(0, absenceTicks - 1);
            multiFaceTicks = Math.max(0, multiFaceTicks - 1);

            const box = faces[0].boundingBox;
            const faceCenterX = box.x + box.width / 2;
            const faceCenterY = box.y + box.height / 2;
            const devX = Math.abs(faceCenterX - width / 2) / (width / 2);
            const devY = Math.abs(faceCenterY - height / 2) / (height / 2);

            // Aspect ratio or severe centroid deviation indicates head turned away
            const aspectRatio = box.width / (box.height || 1);
            if (devX > 0.48 || devY > 0.55 || aspectRatio < 0.65) {
              lookingAwayTicks += 1;
              if (lookingAwayTicks >= 3) {
                reportAnomalyWithSnapshot('LOOKING_AWAY', {
                  detail: `Candidate head pose tilted away from exam screen (devX: ${devX.toFixed(2)}, devY: ${devY.toFixed(2)})`,
                  devX,
                  devY,
                });
              }
            } else {
              lookingAwayTicks = Math.max(0, lookingAwayTicks - 1);
            }
          }
          return;
        } catch {
          // Fall back to pixel analysis if native FaceDetector throws
        }
      }

      // Fallback: Color & Spatial Skin-Clustering Analysis
      // Wide-FOV laptop webcams (e.g. MacBook FaceTime HD) frame faces at ~1.6%-4% of the 320x240 image at normal typing posture.
      const skinRatio = skinPixels / sampledCount;
      if (skinRatio < 0.014) {
        absenceTicks += 1;
        multiFaceTicks = 0;
        lookingAwayTicks = 0;
        if (absenceTicks >= 5) {
          reportAnomalyWithSnapshot('NO_FACE', {
            detail: `Face absence detected (skin area ${ (skinRatio * 100).toFixed(1) }% below threshold)`,
            skin_ratio: skinRatio,
          });
        }
      } else {
        absenceTicks = Math.max(0, absenceTicks - 1);

        // Multiple faces check: significant skin presence on both opposite margins
        const leftRatio = leftThirdSkin / sampledCount;
        const rightRatio = rightThirdSkin / sampledCount;
        if (leftRatio > 0.055 && rightRatio > 0.055) {
          multiFaceTicks += 1;
          if (multiFaceTicks >= 2) {
            reportAnomalyWithSnapshot('MULTIPLE_FACES', {
              detail: 'Multiple candidate skin clusters detected across camera margins',
              left_ratio: leftRatio,
              right_ratio: rightRatio,
            });
          }
        } else {
          multiFaceTicks = Math.max(0, multiFaceTicks - 1);

          // Centroid deviation check
          const avgX = sumSkinX / skinPixels;
          const avgY = sumSkinY / skinPixels;
          const devX = Math.abs(avgX - width / 2) / (width / 2);

          if (devX > 0.52 || avgY > height * 0.85) {
            lookingAwayTicks += 1;
            if (lookingAwayTicks >= 3) {
              reportAnomalyWithSnapshot('LOOKING_AWAY', {
                detail: `Head centroid deviated from exam center (deviation: ${devX.toFixed(2)})`,
                devX,
              });
            }
          } else {
            lookingAwayTicks = Math.max(0, lookingAwayTicks - 1);
          }
        }
      }
      } finally {
        frameAnalyzing = false;
      }
    };

    /**
     * Initializes webcam and Web Audio proctoring.
     */
    const initProctorMedia = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          studentApi.sendTelemetry('CAMERA_BLOCKED', {
            detail: 'Webcam capture API unavailable in browser (enable secure origin / camera policy)',
          }).catch(() => {});
          return;
        }

        let stream = null;
        let audioAllowed = true;

        // Attempt requesting both video and audio
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 320 },
              height: { ideal: 240 },
              facingMode: 'user',
            },
            audio: {
              echoCancellation: true,
              noiseSuppression: false,
              autoGainControl: true,
            },
          });
        } catch {
          // If combined video+audio request failed, fallback to video only
          audioAllowed = false;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 320 },
                height: { ideal: 240 },
                facingMode: 'user',
              },
              audio: false,
            });
          } catch {
            studentApi.sendTelemetry('CAMERA_BLOCKED', {
              detail: 'Webcam permission denied or camera device unavailable during examination',
            }).catch(() => {});
            return;
          }
        }

        if (!alive || !stream) {
          if (stream) stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        // Anti-Malpractice: Virtual Camera & Virtual Audio Device Inspection
        const vTrack = stream.getVideoTracks()[0];
        if (vTrack) {
          vTrack.addEventListener('ended', () => {
            if (muteTimerId) {
              clearTimeout(muteTimerId);
              muteTimerId = null;
            }
            if (alive) {
              studentApi.sendTelemetry('CAMERA_BLOCKED', {
                detail: 'Webcam video track ended or camera was disconnected during exam',
              }).catch(() => {});
            }
          });
          vTrack.addEventListener('mute', () => {
            // macOS AVFoundation/Continuity Camera can emit a brief mute during exposure/startup; debounce 2.5s.
            if (muteTimerId) clearTimeout(muteTimerId);
            muteTimerId = setTimeout(() => {
              muteTimerId = null;
              if (alive && vTrack.muted) {
                studentApi.sendTelemetry('CAMERA_BLOCKED', {
                  detail: 'Webcam video feed muted or obscured during exam',
                }).catch(() => {});
              }
            }, 2500);
          });
          vTrack.addEventListener('unmute', () => {
            if (muteTimerId) {
              clearTimeout(muteTimerId);
              muteTimerId = null;
            }
          });
        }
        if (vTrack && vTrack.label) {
          const vLabel = vTrack.label.toLowerCase();
          const VIRT_CAM_PAT = /(obs\s*virtual|manycam|vmix|vcam|fake|droidcam|iriun|epoccam|camo|snap\s*camera|virtual\s*webcam|splitcam|e2esoft)/i;
          if (VIRT_CAM_PAT.test(vLabel)) {
            studentApi.sendTelemetry('VIRTUAL_CAMERA_DETECTED', { label: vTrack.label, severity: 'CRITICAL', points: 5 }).catch(() => {});
          }
        }
        const aTrack = stream.getAudioTracks()[0];
        if (aTrack && aTrack.label) {
          const aLabel = aTrack.label.toLowerCase();
          const VIRT_AUD_PAT = /(voicemeeter|vb-audio|virtual\s*audio|cable\s*input|cable\s*output|soundflower|blackhole)/i;
          if (VIRT_AUD_PAT.test(aLabel)) {
            studentApi.sendTelemetry('VIRTUAL_AUDIO_DETECTED', { label: aTrack.label, severity: 'HIGH', points: 3 }).catch(() => {});
          }
        }

        if (videoRef.current) {
          const video = videoRef.current;
          video.srcObject = stream;
          const scheduleBaseline = () => {
            if (!alive || hasCapturedBaseline) return;
            if (readyDelayTimerId) clearTimeout(readyDelayTimerId);
            readyDelayTimerId = setTimeout(captureBaselineSnapshot, 600);
          };
          const onReady = () => {
            if (!alive) return;
            video.play().catch(() => {});
            scheduleBaseline();
          };
          video.onloadedmetadata = onReady;
          video.oncanplay = onReady;
          video.play().catch(() => {});

          // Fallback poll in case onloadedmetadata or canplay was already fired
          let attempts = 0;
          const pollReady = () => {
            if (!alive || hasCapturedBaseline) return;
            if (video.readyState >= 2) {
              captureBaselineSnapshot();
            } else if (attempts++ < 15) {
              pollReadyTimerId = setTimeout(pollReady, 500);
            }
          };
          pollReadyTimerId = setTimeout(pollReady, 800);
        }

        // Web Audio API Voice Activity Detector
        if (audioAllowed && stream.getAudioTracks().length > 0) {
          try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
              const audioCtx = new AudioContextClass();
              audioCtxRef.current = audioCtx;
              if (audioCtx.state === 'suspended') {
                const unlockAudio = () => {
                  audioCtx.resume().catch(() => {});
                  document.removeEventListener('pointerdown', unlockAudio);
                  document.removeEventListener('keydown', unlockAudio);
                  cleanupAudioUnlock = null;
                };
                document.addEventListener('pointerdown', unlockAudio, { once: true });
                document.addEventListener('keydown', unlockAudio, { once: true });
                cleanupAudioUnlock = () => {
                  document.removeEventListener('pointerdown', unlockAudio);
                  document.removeEventListener('keydown', unlockAudio);
                };
              }
              const source = audioCtx.createMediaStreamSource(stream);
              const analyser = audioCtx.createAnalyser();
              analyser.fftSize = 512;
              analyser.smoothingTimeConstant = 0.82;
              source.connect(analyser);

              const timeBuf = new Uint8Array(analyser.fftSize);
              const freqBuf = new Uint8Array(analyser.frequencyBinCount);

              // Periodic audio analysis loop every 750ms
              const checkAudio = () => {
                if (!alive || !audioCtxRef.current) return;
                analyser.getByteTimeDomainData(timeBuf);
                analyser.getByteFrequencyData(freqBuf);

                // RMS Calculation
                let sumSq = 0;
                for (let i = 0; i < timeBuf.length; i += 1) {
                  const norm = (timeBuf[i] - 128) / 128;
                  sumSq += norm * norm;
                }
                const rms = Math.sqrt(sumSq / timeBuf.length);

                // Human vocal frequency band (~300 Hz to ~3400 Hz, bins 3 to 38)
                let vocalSum = 0;
                let vocalCount = 0;
                for (let i = 3; i <= 38 && i < freqBuf.length; i += 1) {
                  vocalSum += freqBuf[i];
                  vocalCount += 1;
                }
                const vocalAvg = vocalCount ? vocalSum / vocalCount : 0;

                // Threshold: significant energy within human voice frequencies
                if (rms > 0.055 && vocalAvg > 36) {
                  voiceActivityTicks += 1;
                  if (voiceActivityTicks >= 3) {
                    reportAnomalyWithSnapshot('AUDIO_ANOMALY', {
                      detail: `Background conversation or voice activity detected (rms: ${rms.toFixed(3)}, vocal: ${vocalAvg.toFixed(1)})`,
                      rms,
                      vocal_energy: vocalAvg,
                    });
                  }
                } else {
                  voiceActivityTicks = Math.max(0, voiceActivityTicks - 1);
                }
              };

              if (audioTimerId) clearInterval(audioTimerId);
              audioTimerId = setInterval(checkAudio, 800);
            }
          } catch (audioErr) {
            console.warn('[WebcamProctor] Web Audio setup warning:', audioErr);
          }
        }

        // Periodic video tracking loop every 900ms
        analysisTimerId = setInterval(analyzeVideoFrame, 900);

        // Periodic baseline snapshot every 60 seconds
        baselineTimerId = setInterval(captureBaselineSnapshot, 60000);
      } catch (err) {
        console.warn('[WebcamProctor] Initialization notice:', err?.message || err);
      }
    };

    initProctorMedia();

    return () => {
      alive = false;
      if (cleanupAudioUnlock) cleanupAudioUnlock();
      if (baselineRetryTimerId) clearTimeout(baselineRetryTimerId);
      if (pollReadyTimerId) clearTimeout(pollReadyTimerId);
      if (readyDelayTimerId) clearTimeout(readyDelayTimerId);
      if (muteTimerId) clearTimeout(muteTimerId);
      if (baselineTimerId) clearInterval(baselineTimerId);
      if (analysisTimerId) clearInterval(analysisTimerId);
      if (audioTimerId) clearInterval(audioTimerId);
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close().catch(() => {});
        } catch { /* ignore */ }
        audioCtxRef.current = null;
      }
      if (streamRef.current) {
        try {
          streamRef.current.getTracks().forEach((t) => t.stop());
        } catch { /* ignore */ }
        streamRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ position: 'fixed', bottom: 0, right: 0, width: 2, height: 2, opacity: 0.01, pointerEvents: 'none', overflow: 'hidden', zIndex: -100 }} aria-hidden="true">
      <video ref={videoRef} playsInline muted autoPlay width="320" height="240" />
      <canvas ref={canvasRef} width="320" height="240" />
    </div>
  );
}
