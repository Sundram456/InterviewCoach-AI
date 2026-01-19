"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type GazeDirection = "center" | "left" | "right" | "unknown";

export type UseEyeTrackerOptions = {
  enabled: boolean;
  getVideoElement: () => HTMLVideoElement | null;
  sampleIntervalMs?: number;
  locateFile?: (file: string) => string;
};

export type UseEyeTrackerResult = {
  eyeContactPercent: number;
  gaze: GazeDirection;
  totalChecks: number;
  goodGazeChecks: number;
  isRunning: boolean;
  error: string | null;
  reset: () => void;
  faceCount: number;
};

type Landmark = { x: number; y: number; z?: number };

function safeGazeRatio(iris: Landmark, leftCorner: Landmark, rightCorner: Landmark): number | null {
  const denom = rightCorner.x - leftCorner.x;
  if (!Number.isFinite(denom) || Math.abs(denom) < 1e-6) return null;

  let ratio = (iris.x - leftCorner.x) / denom;

  // If the eye corners are flipped (e.g. mirrored input), normalize by swapping.
  if (!Number.isFinite(ratio) || ratio < 0 || ratio > 1) {
    const denom2 = leftCorner.x - rightCorner.x;
    if (!Number.isFinite(denom2) || Math.abs(denom2) < 1e-6) return null;
    ratio = (iris.x - rightCorner.x) / denom2;
  }

  if (!Number.isFinite(ratio)) return null;
  return Math.max(0, Math.min(1, ratio));
}

function classifyGaze(ratio: number): GazeDirection {
  // Spec thresholds:
  // > 0.7 = Looking Left (Bad)
  // < 0.3 = Looking Right (Bad)
  // 0.3 to 0.7 = Center (Good)
  if (ratio > 0.7) return "left";
  if (ratio < 0.3) return "right";
  return "center";
}

async function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

export function useEyeTracker(options: UseEyeTrackerOptions): UseEyeTrackerResult {
  const { enabled, getVideoElement, sampleIntervalMs = 200 } = options;

  const locateFile = useMemo(() => {
    return (
      options.locateFile ??
      ((file: string) => {
        // Load assets locally from /public (we already vendor these for stability).
        return `/mediapipe/face_mesh/${file}`;
      })
    );
  }, [options.locateFile]);

  const [eyeContactPercent, setEyeContactPercent] = useState(0);
  const [gaze, setGaze] = useState<GazeDirection>("unknown");
  const [totalChecks, setTotalChecks] = useState(0);
  const [goodGazeChecks, setGoodGazeChecks] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [faceCount, setFaceCount] = useState(0); // New state

  const lastGazeRef = useRef<GazeDirection>("unknown");
  const countersRef = useRef({ total: 0, good: 0 });

  const faceMeshRef = useRef<any>(null);
  const cameraRef = useRef<any>(null);
  const scoreTimerRef = useRef<number | null>(null);

  const reset = useCallback(() => {
    countersRef.current = { total: 0, good: 0 };
    setTotalChecks(0);
    setGoodGazeChecks(0);
    setEyeContactPercent(0);
    setGaze("unknown");
    setFaceCount(0);
    lastGazeRef.current = "unknown";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function stopAll() {
      if (scoreTimerRef.current) {
        window.clearInterval(scoreTimerRef.current);
        scoreTimerRef.current = null;
      }

      try {
        const cam = cameraRef.current;
        if (cam?.stop) cam.stop();
      } catch {
        // ignore
      } finally {
        cameraRef.current = null;
      }

      try {
        const fm = faceMeshRef.current;
        if (fm?.close) fm.close();
      } catch {
        // ignore
      } finally {
        faceMeshRef.current = null;
      }

      setIsRunning(false);
    }

    async function start() {
      setError(null);

      // Ensure we don't leave previous instances running.
      await stopAll();

      if (!enabled) return;

      try {
        const [{ FaceMesh }, { Camera }] = await Promise.all([
          import("@mediapipe/face_mesh"),
          import("@mediapipe/camera_utils"),
        ]);

        if (cancelled) return;

        // Wait for the webcam video element to be ready.
        let video: HTMLVideoElement | null = null;
        for (let i = 0; i < 300; i++) {
          if (cancelled) return;
          video = getVideoElement();
          if (video && video.readyState >= 2 && video.videoWidth > 0) break;
          await nextAnimationFrame();
        }

        if (cancelled) return;
        if (!video) throw new Error("Webcam video element not available.");

        const faceMesh = new FaceMesh({ locateFile });
        faceMeshRef.current = faceMesh;

        faceMesh.setOptions({
          maxNumFaces: 4, // Increased to detect multiple people
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        faceMesh.onResults((results: any) => {
          const landmarksList = results?.multiFaceLandmarks as Landmark[][] | undefined;

          if (!landmarksList || landmarksList.length === 0) {
            lastGazeRef.current = "unknown";
            setGaze("unknown");
            setFaceCount(0);
            return;
          }

          setFaceCount(landmarksList.length);

          // We only analyze gaze for the FIRST face (assuming user is primary).
          // But knowing faceCount > 1 allows UI to show warnings.
          const landmarks = landmarksList[0];

          if (landmarks.length < 474) {
            lastGazeRef.current = "unknown";
            setGaze("unknown");
            return;
          }

          // Spec landmarks:
          // Left Eye: Iris (468), Left Corner (33), Right Corner (133)
          // Right Eye: Iris (473), Left Corner (362), Right Corner (263)
          const leftIris = landmarks[468];
          const leftCorner = landmarks[33];
          const rightCorner = landmarks[133];

          const rightIris = landmarks[473];
          const rightLeftCorner = landmarks[362];
          const rightRightCorner = landmarks[263];

          if (!leftIris || !leftCorner || !rightCorner || !rightIris || !rightLeftCorner || !rightRightCorner) {
            lastGazeRef.current = "unknown";
            setGaze("unknown");
            return;
          }

          const leftRatio = safeGazeRatio(leftIris, leftCorner, rightCorner);
          const rightRatio = safeGazeRatio(rightIris, rightLeftCorner, rightRightCorner);

          if (leftRatio == null || rightRatio == null) {
            lastGazeRef.current = "unknown";
            setGaze("unknown");
            return;
          }

          const avgRatio = (leftRatio + rightRatio) / 2;
          const dir = classifyGaze(avgRatio);

          lastGazeRef.current = dir;
          setGaze(dir);
        });

        const camera = new Camera(video, {
          onFrame: async () => {
            // Camera utils calls onFrame continuously; FaceMesh is async.
            try {
              if (faceMeshRef.current) await faceMeshRef.current.send({ image: video! });
            } catch {
              // ignore transient errors
            }
          },
          width: video.videoWidth || 640,
          height: video.videoHeight || 480,
        });

        cameraRef.current = camera;
        await camera.start();

        setIsRunning(true);

        // Score accumulation every 200ms (spec).
        scoreTimerRef.current = window.setInterval(() => {
          const current = lastGazeRef.current;
          if (current === "unknown") return;

          countersRef.current.total += 1;
          if (current === "center") countersRef.current.good += 1;

          const total = countersRef.current.total;
          const good = countersRef.current.good;
          const pct = total > 0 ? Math.round((good / total) * 100) : 0;

          setTotalChecks(total);
          setGoodGazeChecks(good);
          setEyeContactPercent(pct);
        }, sampleIntervalMs);
      } catch (e: any) {
        if (cancelled) return;
        console.error("Eye Tracker Error:", e);
        setError(e?.message ?? "Failed to start eye tracking");
        setIsRunning(false);
      }
    }

    start();

    return () => {
      cancelled = true;
      stopAll();
    };
  }, [enabled, getVideoElement, locateFile, sampleIntervalMs]);

  return {
    eyeContactPercent,
    gaze,
    totalChecks,
    goodGazeChecks,
    isRunning,
    error,
    reset,
    faceCount,
  };
}
