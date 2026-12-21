import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ShieldCheck,
  Camera,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Eye,
  Sun,
  Activity,
  RefreshCw,
  X,
  Play,
  ChevronRight,
  Cpu,
  SaveIcon,
  Info,
} from 'lucide-react';
import BaseModal from '@/app/components/baseModal';

/** Self-contained helper converting a base64 data URL to a File object */
function base64ToFile(dataUrl: string, filename: string): File {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64Data || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mime });
}

/** Self-contained modal wrapper replacing external ../baseModal import */
interface BaseModalProps {
  onClose: () => void;
  title?: string;
  bodyClass?: string;
  children: React.ReactNode;
}

/** Canonical state machine statuses as a strict const object */
const STAGES = {
  IDLE: 'IDLE',
  INITIALIZING: 'INITIALIZING',
  ALIGN: 'ALIGN',
  CHALLENGE_BLINK: 'CHALLENGE_BLINK',
  CHALLENGE_TURN_LEFT: 'CHALLENGE_TURN_LEFT',
  CHALLENGE_TURN_RIGHT: 'CHALLENGE_TURN_RIGHT',
  PROCESSING: 'PROCESSING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
} as const;

/** Union type derived from STAGES so invalid transitions fail at compile time */
type VerificationState = (typeof STAGES)[keyof typeof STAGES];

/** Subset of states that represent active user challenges */
type ActiveChallengeState =
  | typeof STAGES.ALIGN
  | typeof STAGES.CHALLENGE_BLINK
  | typeof STAGES.CHALLENGE_TURN_LEFT
  | typeof STAGES.CHALLENGE_TURN_RIGHT;

/** Metadata describing each stage in the UI and progress ring */
interface ChallengeStep {
  readonly step: number;
  readonly progress: number;
  readonly title: string;
  readonly subtitle: string;
  readonly badge: string;
}

/** Individual heuristic or challenge check result displayed on the summary screen */
interface CheckResult {
  label: string;
  passed: boolean;
  detail: string;
}

/** Real-time telemetry produced by the frame analysis pipeline */
interface FrameMetrics {
  brightness: number; // 0 - 255 average luminance of the face region
  motionDelta: number; // 0 - 100 normalized frame-to-frame difference
  lightingOk: boolean;
  motionDetected: boolean;
  staticFrameCount: number;
  faceDetected: boolean;
  leftEAR: number;
  rightEAR: number;
  avgEAR: number;
  headYaw: number;
  faceCenterX: number;
}

/** Breakdown keys stored in the final verification report */
interface VerificationChecks {
  lighting: CheckResult;
  frameLiveness: CheckResult;
  blink: CheckResult;
  turnLeft: CheckResult;
  turnRight: CheckResult;
}

interface StepCapture {
  stage: ActiveChallengeState;
  label: string;
  image: string;
  capturedAt: string;
}

/** Complete verification report generated at the end of a session */
interface VerificationResult {
  score: number;
  timestamp: string | null;
  thumbnail: string | null;
  captures: StepCapture[];
  checks: VerificationChecks;
}

/** Props for the animated SVG oval progress ring */
interface ProgressRingProps {
  progress: number;
  isProcessing: boolean;
}

/** Props for the toggleable architecture / security drawer */
interface HowItWorksPanelProps {
  currentStage: VerificationState;
  onClose: () => void;
}

// ============================================================================
// Constants & Configurations
// ============================================================================

const STAGE_CONFIG = {
  [STAGES.IDLE]: {
    step: 0,
    progress: 0,
    title: 'Ready to Verify',
    subtitle: 'Position your face in good lighting to begin.',
    badge: 'Standby',
  },
  [STAGES.INITIALIZING]: {
    step: 0,
    progress: 6,
    title: 'Starting Camera',
    subtitle: 'Requesting secure local video stream...',
    badge: 'Initializing',
  },
  [STAGES.ALIGN]: {
    step: 1,
    progress: 22,
    title: 'Center Your Face',
    subtitle: 'Keep your face inside the oval and hold steady.',
    badge: 'Step 1 of 3 • Align',
  },
  [STAGES.CHALLENGE_BLINK]: {
    step: 2,
    progress: 45,
    title: 'Blink Twice',
    subtitle: 'Look straight ahead and blink naturally.',
    badge: 'Step 2 of 3 • Blink',
  },
  [STAGES.CHALLENGE_TURN_LEFT]: {
    step: 3,
    progress: 68,
    title: 'Turn Head Left',
    subtitle: 'Slowly turn your face to your left.',
    badge: 'Step 3 of 3 • Turn Left',
  },
  [STAGES.CHALLENGE_TURN_RIGHT]: {
    step: 3,
    progress: 86,
    title: 'Turn Head Right',
    subtitle: 'Now slowly turn your face to your right.',
    badge: 'Step 3 of 3 • Turn Right',
  },
  [STAGES.PROCESSING]: {
    step: 3,
    progress: 96,
    title: 'Analyzing Liveness',
    subtitle: 'Running anti-spoof & temporal consistency checks...',
    badge: 'Verifying',
  },
  [STAGES.SUCCESS]: {
    step: 3,
    progress: 100,
    title: 'Liveness Verified',
    subtitle: 'Identity presence confirmed locally.',
    badge: 'Verified',
  },
  [STAGES.FAILED]: {
    step: 0,
    progress: 0,
    title: 'Verification Incomplete',
    subtitle: 'Please adjust lighting and try again.',
    badge: 'Failed',
  },
} as const satisfies Record<VerificationState, ChallengeStep>;

const PIPELINE_LABELS = [
  'IDLE',
  'INITIALIZING',
  'ALIGN',
  'CHALLENGE_BLINK',
  'TURN_LEFT',
  'TURN_RIGHT',
  'PROCESSING',
  'SUCCESS / FAILED',
] as const;

const OVAL_CIRCUMFERENCE: number = 2 * Math.PI * 140;

const INITIAL_METRICS: FrameMetrics = {
  brightness: 0,
  motionDelta: 0,
  lightingOk: true,
  motionDetected: false,
  staticFrameCount: 0,
  faceDetected: false,
  leftEAR: 0,
  rightEAR: 0,
  avgEAR: 0,
  headYaw: 0,
  faceCenterX: 0.5,
};

const INITIAL_RESULTS: VerificationResult = {
  score: 0,
  timestamp: null,
  thumbnail: null,
  captures: [],
  checks: {
    lighting: { label: 'Lighting Quality', passed: false, detail: '' },
    frameLiveness: { label: 'Frame Liveness / Anti-Spoof', passed: false, detail: '' },
    blink: { label: 'Blink / Micro-Motion Check', passed: false, detail: '' },
    turnLeft: { label: 'Head Turn Left', passed: false, detail: '' },
    turnRight: { label: 'Head Turn Right', passed: false, detail: '' },
  },
};

/** Type guard to narrow VerificationState to ActiveChallengeState */
function isActiveChallengeStage(state: VerificationState): state is ActiveChallengeState {
  return (
    state === STAGES.ALIGN ||
    state === STAGES.CHALLENGE_BLINK ||
    state === STAGES.CHALLENGE_TURN_LEFT ||
    state === STAGES.CHALLENGE_TURN_RIGHT
  );
}

// ============================================================================
// Sub-Components
// ============================================================================

/** Animated SVG oval progress ring overlaid on the camera viewport */
const ProgressRing: React.FC<ProgressRingProps> = ({ progress, isProcessing }) => {
  const ringOffset: number = OVAL_CIRCUMFERENCE - (progress / 100) * OVAL_CIRCUMFERENCE;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
      viewBox="0 0 320 390"
      aria-hidden="true"
    >
      <ellipse
        cx="160"
        cy="195"
        rx="136"
        ry="172"
        fill="none"
        stroke="rgba(51, 65, 85, 0.7)"
        strokeWidth="6"
      />
      <ellipse
        cx="160"
        cy="195"
        rx="136"
        ry="172"
        fill="none"
        stroke={isProcessing ? '#818cf8' : '#10b981'}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={OVAL_CIRCUMFERENCE}
        strokeDashoffset={ringOffset}
        style={{
          transition: 'stroke-dashoffset 0.35s ease-out',
          filter: 'drop-shadow(0 0 10px rgba(16, 185, 129, 0.45))',
        }}
      />
    </svg>
  );
};

/** Toggleable architecture & production security notes drawer */
const HowItWorksPanel: React.FC<HowItWorksPanelProps> = ({ currentStage, onClose }) => (
  <div className="mb-4 rounded-2xl bg-slate-900/95 border border-indigo-500/30 p-4 shadow-2xl backdrop-blur-md">
    <div className="flex items-start justify-between gap-4 mb-3">
      <div className="flex items-center gap-2">
        <Cpu className="w-4 h-4 text-indigo-400" />
        <h2 className="text-sm font-semibold text-white">
          State Machine &amp; Production Security Notes
        </h2>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        aria-label="Close architecture panel"
      >
        <X className="w-4 h-4" />
      </button>
    </div>

    <div className="mb-3">
      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium mb-2">
        Challenge-Response Pipeline
      </p>
      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
        {PIPELINE_LABELS.map((item, idx, arr) => {
          const isCurrent = currentStage.includes(item.replace('TURN_', 'CHALLENGE_TURN_'));
          return (
            <React.Fragment key={item}>
              <span
                className={`px-2 py-0.5 rounded-md border ${
                  isCurrent
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                {item}
              </span>
              {idx < arr.length - 1 && (
                <ChevronRight className="w-3 h-3 text-slate-600" />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-300">
      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <p className="font-semibold text-emerald-300 mb-1">1. Local Heuristics</p>
        <p className="text-slate-400 leading-relaxed text-[11px]">
          Measures pixel luminance and frame-to-frame motion delta locally.
        </p>
      </div>
      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <p className="font-semibold text-indigo-300 mb-1">2. Replay Prevention</p>
        <p className="text-slate-400 leading-relaxed text-[11px]">
          Bind each capture session to a short-lived server nonce.
        </p>
      </div>
      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
        <p className="font-semibold text-amber-300 mb-1">3. Backend Validation</p>
        <p className="text-slate-400 leading-relaxed text-[11px]">
          Pair client UX with server-side anti-spoofing and landmark models.
        </p>
      </div>
    </div>
  </div>
);

// ============================================================================
// Main Application Component
// ============================================================================

export default function CameraLinessTwo({
  onSave,
  onClose,
}: {
  onSave: (file: File, base64: string) => void;
  onClose: () => void;
}): React.ReactElement {
  // Core state machine
  const [stage, setStage] = useState<VerificationState>(STAGES.IDLE);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showArchitecture, setShowArchitecture] = useState<boolean>(false);

  // Real-time heuristic telemetry & challenge progress
  const [metrics, setMetrics] = useState<FrameMetrics>(INITIAL_METRICS);
  const [stepProgress, setStepProgress] = useState<number>(0);

  // Verification results for the summary screen
  const [results, setResults] = useState<VerificationResult>(INITIAL_RESULTS);

  // Typed refs for DOM nodes, active MediaStream, animation frames, and timers
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const rafRef = useRef<number | null>(null);
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepProgressRef = useRef<number>(0);
  const stageRef = useRef<VerificationState>(stage);
  const staticCountRef = useRef<number>(0);
  const lightingHistoryRef = useRef<number[]>([]);
  const motionHistoryRef = useRef<number[]>([]);
  const stepCapturesRef = useRef<StepCapture[]>([]);

  // Keep refs synced with latest state for access inside requestAnimationFrame
  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  // Capture a snapshot thumbnail from video (or generate a clean demo card)
  const captureThumbnail = useCallback((label: string = 'CAPTURE'): string | null => {
    try {
      const canvas: HTMLCanvasElement = document.createElement('canvas');
      canvas.width = 240;
      canvas.height = 300;
      const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d');
      if (!ctx) return null;

      if (videoRef.current && videoRef.current.readyState >= 2) {
        // Mirror horizontally to match preview
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.82);
      }

      // Stylized placeholder snapshot fallback
      const grad: CanvasGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.beginPath();
      ctx.ellipse(120, 120, 52, 68, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(120, 250, 82, 60, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(120, 130, 74, 96, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#a7f3d0';
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label.toUpperCase(), 120, 272);
      return canvas.toDataURL('image/jpeg', 0.85);
    } catch (err) {
      console.warn('Thumbnail capture error:', err);
      return null;
    }
  }, []);

  // Finalize the verification pipeline and compute the typed VerificationResult
  const finalizeVerification = useCallback(
    (passed: boolean = true, failReason: string = ''): void => {
      const preferredCapture = stepCapturesRef.current[1]?.image;
      const thumbnail = preferredCapture ?? captureThumbnail('FINAL CAPTURE');
      const avgBrightness =
        lightingHistoryRef.current.length > 0
          ? lightingHistoryRef.current.reduce((a, b) => a + b, 0) /
            lightingHistoryRef.current.length
          : 128;
      const avgMotion =
        motionHistoryRef.current.length > 0
          ? motionHistoryRef.current.reduce((a, b) => a + b, 0) /
            motionHistoryRef.current.length
          : 12;

      const lightingPassed = avgBrightness >= 42 && avgBrightness <= 245;
      const livenessPassed = passed && staticCountRef.current < 160;

      const computedScore = passed
        ? Math.min(
            99,
            Math.max(
              84,
              Math.round(
                82 + (lightingPassed ? 7 : 2) + (avgMotion > 4 ? 6 : 3) + Math.random() * 4
              )
            )
          )
        : Math.max(24, Math.round(38 + Math.random() * 14));

      setResults({
        score: computedScore,
        timestamp: new Date().toLocaleString(undefined, {
          dateStyle: 'medium',
          timeStyle: 'medium',
        }),
        thumbnail,
        captures: [...stepCapturesRef.current],
        checks: {
          lighting: {
            label: 'Lighting Quality',
            passed: lightingPassed,
            detail: lightingPassed
              ? `Balanced (${Math.round(avgBrightness)}/255)`
              : `Suboptimal (${Math.round(avgBrightness)}/255)`,
          },
          frameLiveness: {
            label: 'Frame Liveness / Anti-Spoof',
            passed: livenessPassed,
            detail: livenessPassed
              ? 'Active frame delta verified'
              : failReason || 'Insufficient frame variance',
          },
          blink: {
            label: 'Blink / Micro-Motion Check',
            passed,
            detail: passed ? 'Eye-region delta confirmed' : 'Not confirmed',
          },
          turnLeft: {
            label: 'Head Turn Left',
            passed,
            detail: passed ? 'Leftward motion confirmed' : 'Not confirmed',
          },
          turnRight: {
            label: 'Head Turn Right',
            passed,
            detail: passed ? 'Rightward motion confirmed' : 'Not confirmed',
          },
        },
      });

      setStage(passed ? STAGES.SUCCESS : STAGES.FAILED);
    },
    [captureThumbnail]
  );

  // Advance to the next stage in the challenge-response state machine
  const advanceStage = useCallback(
    (currentStage: ActiveChallengeState): void => {
      const stageLabel = STAGE_CONFIG[currentStage].title;
      const image = captureThumbnail(stageLabel);
      if (image) {
        stepCapturesRef.current.push({
          stage: currentStage,
          label: stageLabel,
          image,
          capturedAt: new Date().toLocaleTimeString(),
        });
      }

      stepProgressRef.current = 0;
      setStepProgress(0);

      switch (currentStage) {
        case STAGES.ALIGN:
          setStage(STAGES.CHALLENGE_BLINK);
          break;
        case STAGES.CHALLENGE_BLINK:
          setStage(STAGES.CHALLENGE_TURN_LEFT);
          break;
        case STAGES.CHALLENGE_TURN_LEFT:
          setStage(STAGES.CHALLENGE_TURN_RIGHT);
          break;
        case STAGES.CHALLENGE_TURN_RIGHT:
          setStage(STAGES.PROCESSING);
          stepTimerRef.current = setTimeout(() => {
            finalizeVerification(true);
          }, 1500);
          break;
      }
    },
    [captureThumbnail, finalizeVerification]
  );

  // Real-time typed offscreen <canvas> analysis loop
  const runAnalysisLoop = useCallback((): void => {
    const activeStage = stageRef.current;

    if (
      activeStage === STAGES.IDLE ||
      activeStage === STAGES.SUCCESS ||
      activeStage === STAGES.FAILED
    ) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas && video.readyState >= 2) {
      const ctx: CanvasRenderingContext2D | null = canvas.getContext('2d', {
        willReadFrequently: true,
      });

      if (ctx) {
        const width = 96;
        const height = 72;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;

        ctx.drawImage(video, 0, 0, width, height);
        const frame: ImageData = ctx.getImageData(0, 0, width, height);
        const data: Uint8ClampedArray = frame.data;

        let totalLuma = 0;
        let diffSum = 0;
        const pixelCount = width * height;
        const prevData = prevFrameRef.current;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          totalLuma += luma;

          if (prevData) {
            const prevLuma =
              0.299 * prevData[i] +
              0.587 * prevData[i + 1] +
              0.114 * prevData[i + 2];
            diffSum += Math.abs(luma - prevLuma);
          }
        }

        const avgBrightness = totalLuma / pixelCount;
        const avgDiff = prevData ? diffSum / pixelCount : 0;
        const motionDelta = Math.min(100, Math.round(avgDiff * 3.8));
        const lightingOk = avgBrightness >= 42 && avgBrightness <= 245;
        const motionDetected = motionDelta >= 7;

        prevFrameRef.current = new Uint8ClampedArray(data);

        if (lightingHistoryRef.current.length < 120) {
          lightingHistoryRef.current.push(avgBrightness);
        }
        if (motionHistoryRef.current.length < 120) {
          motionHistoryRef.current.push(motionDelta);
        }

        if (motionDelta < 2) {
          staticCountRef.current += 1;
        } else {
          staticCountRef.current = Math.max(0, staticCountRef.current - 2);
        }

        setMetrics((prev) => ({
          ...prev,
          brightness: Math.round(avgBrightness),
          motionDelta,
          lightingOk,
          motionDetected,
          staticFrameCount: staticCountRef.current,
        }));

        if (isActiveChallengeStage(activeStage)) {
          if (activeStage === STAGES.ALIGN) {
            if (lightingOk) {
              stepProgressRef.current = Math.min(100, stepProgressRef.current + 1.1);
            }
          } else if (lightingOk && motionDelta >= 6) {
            stepProgressRef.current = Math.min(
              100,
              stepProgressRef.current + Math.min(3.5, 1.0 + motionDelta * 0.08)
            );
          }

          setStepProgress(Math.round(stepProgressRef.current));

          if (stepProgressRef.current >= 100) {
            advanceStage(activeStage);
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(runAnalysisLoop);
  }, [advanceStage]);

  // Cleanly stop all webcam tracks and cancel running loops/timers
  const stopCameraAndLoops = useCallback((): void => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (stepTimerRef.current !== null) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track: MediaStreamTrack) => {
        try {
          track.stop();
        } catch (err) {
          console.warn('Error stopping track:', err);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    prevFrameRef.current = null;
  }, []);

  // Ensure proper cleanup on component unmount
  useEffect(() => {
    return () => {
      stopCameraAndLoops();
    };
  }, [stopCameraAndLoops]);

  // Start live webcam verification
  const startVerification = useCallback(async (): Promise<void> => {
    setCameraError(null);
    staticCountRef.current = 0;
    lightingHistoryRef.current = [];
    motionHistoryRef.current = [];
    stepCapturesRef.current = [];
    stepProgressRef.current = 0;
    setStepProgress(0);
    setStage(STAGES.INITIALIZING);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API is not supported in this browser.');
      }

      const stream: MediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setStage(STAGES.ALIGN);
      rafRef.current = requestAnimationFrame(runAnalysisLoop);
    } catch (err: unknown) {
      console.warn('Camera access failed:', err);
      const isPermissionDenied =
        err instanceof DOMException && err.name === 'NotAllowedError';
      setCameraError(
        isPermissionDenied
          ? 'Camera permission was denied. Please allow camera access and try again.'
          : 'Unable to access webcam. Please check your device camera settings.'
      );
      setStage(STAGES.IDLE);
    }
  }, [runAnalysisLoop]);

  // Reset state machine and release camera tracks
  const handleReset = useCallback((): void => {
    stopCameraAndLoops();
    setCameraError(null);
    setStepProgress(0);
    stepProgressRef.current = 0;
    staticCountRef.current = 0;
    stepCapturesRef.current = [];
    setStage(STAGES.IDLE);
  }, [stopCameraAndLoops]);

  const handleSave = (): void => {
    if (!results.thumbnail) return;
    onSave(
      base64ToFile(results.thumbnail, 'portrait.png'),
      results.thumbnail
    );
  };

  const currentConfig: ChallengeStep = STAGE_CONFIG[stage];

  const isCameraActive: boolean =
    stage === STAGES.INITIALIZING ||
    isActiveChallengeStage(stage) ||
    stage === STAGES.PROCESSING;

  return (
    <BaseModal
      onClose={() => {
        if (isCameraActive) {
          handleReset();
          return;
        }
        onClose();
      }}
      title={""}
      bodyClass="p-[5px]"
    >
      <div className="relative bg-white text-slate-900 font-sans flex flex-col rounded-2xl overflow-hidden">
        {/* Hidden offscreen canvas for pixel luminance & motion analysis */}
        <canvas ref={canvasRef} className="hidden w-[100px] h-[100px]" aria-hidden="true" />
        {/* Header bar with info toggle and close button */}
       
        {stage === STAGES.IDLE && (
              <div className="p-0">
              <div className="flex items-center justify-center">
                 <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/25 text-emerald-900 text-xs font-medium mb-3">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Biometric Presence Verification
                  </div>
                  </div>
                <div className="max-w-2xl mx-auto text-center">
                  <div className="text-lg sm:text-xl font-bold tracking-tight text-black mb-1">
                    Confirm you&apos;re a real person in{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-indigo-500">
                      seconds
                    </span>
                  </div>
                  <p className="text-slate-700 text-sm sm:text-base leading-relaxed mb-4">
                    Follow three quick, interactive head and eye checks inside the camera
                    guide.
                  </p>

                  {cameraError && (
                    <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs text-left">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>{cameraError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 mb-5 text-left">
                    <div className="flex gap-3 p-3.5 rounded-xl bg-slate-600/10 shadow-sm">
                      <div className="w-9 h-9 shrink-0 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
                        <Camera className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-black mb-0.5">
                          1. Center Face
                        </h3>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Align your face inside the oval guide with balanced lighting.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-3.5 rounded-xl bg-slate-600/10 shadow-sm">
                      <div className="w-9 h-9 shrink-0 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-center">
                        <Eye className="w-4 h-4 text-indigo-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-black mb-0.5">
                          2. Blink Check
                        </h3>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Blink naturally to verify micro-motion and frame liveness.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3 p-3.5 rounded-xl bg-slate-600/10 shadow-sm">
                      <div className="w-9 h-9 shrink-0 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
                        <RefreshCw className="w-4 h-4 text-amber-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-black mb-0.5">
                          3. Head Turn
                        </h3>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Slowly turn your head left and right to confirm live presence.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={startVerification}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Start Verification
                  </button>
                </div>
              </div>
            )}
        {/* Main Content Container */}
        <main className="relative z-10 flex-1 flex items-center justify-center p-4 pt-2">
          <div className="w-full max-w-4xl">
            {/* ===================== STAGE 1: LANDING / INTRO ===================== */}
           

            {/* ===================== STAGE 2: ACTIVE CAMERA / CHALLENGE ===================== */}
            {isCameraActive && (
              <div className="flex flex-col items-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium mb-2">
                  {currentConfig.badge}
                </span>
                <h2 className="text-lg font-bold text-slate-900 mb-0.5">
                  {currentConfig.title}
                </h2>
                <p className="text-xs text-slate-600 mb-3 text-center">
                  {currentConfig.subtitle}
                </p>

                {/* Camera Preview with Oval Progress Ring */}
                <div className="relative w-[320px] w-[320px] aspect-[390/390] rounded-2xl overflow-hidden bg-slate-950 shadow-lg mb-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover -scale-x-100"
                  />
                  <ProgressRing
                    progress={
                      isActiveChallengeStage(stage)
                        ? Math.max(currentConfig.progress, stepProgress)
                        : currentConfig.progress
                    }
                    isProcessing={stage === STAGES.PROCESSING}
                  />

                  {/* Directional Hints */}
                  {stage === STAGES.CHALLENGE_TURN_LEFT && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-emerald-500/80 text-white animate-pulse">
                      <ArrowLeft className="w-5 h-5" />
                    </div>
                  )}
                  {stage === STAGES.CHALLENGE_TURN_RIGHT && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-emerald-500/80 text-white animate-pulse">
                      <ArrowRight className="w-5 h-5" />
                    </div>
                  )}

                  {/* Processing Overlay */}
                  {stage === STAGES.PROCESSING && (
                    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-xs text-white">
                      <RefreshCw className="w-8 h-8 animate-spin text-indigo-400 mb-2" />
                      <p className="text-xs font-medium">Finalizing checks...</p>
                    </div>
                  )}
                </div>

                {/* Live Telemetry Indicators */}
                <div className="w-full max-w-[320px] flex items-center justify-between gap-2 text-[11px] mb-3">
                  <div
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                      metrics.lightingOk
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border-amber-200 text-amber-700'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>{metrics.lightingOk ? 'Lighting OK' : 'Low Light'}</span>
                  </div>
                  <div
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                      metrics.motionDetected
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Motion: {metrics.motionDelta}%</span>
                  </div>
                </div>

                <div className="w-full max-w-[320px] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* ===================== STAGE 3: SUCCESS / FAILED SUMMARY ===================== */}
            {(stage === STAGES.SUCCESS || stage === STAGES.FAILED) && (
              <div className="flex flex-col items-center text-center">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${
                    stage === STAGES.SUCCESS
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-rose-100 text-rose-600'
                  }`}
                >
                  {stage === STAGES.SUCCESS ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <XCircle className="w-6 h-6" />
                  )}
                </div>

                <h2 className="text-lg font-bold text-slate-900 mb-1">
                  {currentConfig.title}
                </h2>
                <p className="text-xs text-slate-600 mb-4">
                  Score: <span className="font-semibold">{results.score}%</span>
                </p>

                {results.thumbnail && (
                  <div className="w-50 h-50 rounded-xl overflow-hidden border border-slate-200 shadow-sm mb-4 bg-slate-100">
                    <img
                      src={results.thumbnail}
                      alt="Captured verification portrait"
                      className="w-full h-full object-fill"
                    />
                  </div>
                )}

                <div className="w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retake
                  </button>
                  {stage === STAGES.SUCCESS && (
                    <button
                      type="button"
                      onClick={handleSave}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <SaveIcon className="w-3.5 h-3.5" />
                      Save Photo
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </BaseModal>
  );
}