import { useRef, useEffect, useCallback } from "react";
import type { OrbState } from "../types";

/* ------------------------------------------------------------------ */
/*  Color config per state                                            */
/* ------------------------------------------------------------------ */

interface OrbColors {
  core: string;
  glow: string;
  ring: string;
}

const STATE_COLORS: Record<OrbState, OrbColors> = {
  disconnected: {
    core: "rgba(113, 113, 122, 0.25)",   // zinc-500 dim
    glow: "rgba(113, 113, 122, 0.05)",
    ring: "rgba(113, 113, 122, 0.15)",
  },
  connecting: {
    core: "rgba(250, 204, 21, 0.35)",     // yellow
    glow: "rgba(250, 204, 21, 0.08)",
    ring: "rgba(250, 204, 21, 0.2)",
  },
  idle: {
    core: "rgba(96, 165, 250, 0.3)",      // blue
    glow: "rgba(96, 165, 250, 0.06)",
    ring: "rgba(96, 165, 250, 0.15)",
  },
  listening: {
    core: "rgba(251, 146, 60, 0.45)",     // orange
    glow: "rgba(251, 146, 60, 0.1)",
    ring: "rgba(251, 146, 60, 0.25)",
  },
  speaking: {
    core: "rgba(74, 222, 128, 0.4)",      // green
    glow: "rgba(74, 222, 128, 0.08)",
    ring: "rgba(74, 222, 128, 0.2)",
  },
};

const STATE_LABELS: Record<OrbState, string> = {
  disconnected: "Voice assistant disconnected",
  connecting: "Connecting to voice assistant",
  idle: "Voice assistant ready. Click or press Space to start speaking",
  listening: "Listening for your voice. Click or press Space to stop",
  speaking: "Assistant is speaking",
};

/* ------------------------------------------------------------------ */
/*  Lerp helper                                                       */
/* ------------------------------------------------------------------ */

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(
  from: [number, number, number, number],
  to: [number, number, number, number],
  t: number,
): string {
  const r = Math.round(lerp(from[0], to[0], t));
  const g = Math.round(lerp(from[1], to[1], t));
  const b = Math.round(lerp(from[2], to[2], t));
  const a = lerp(from[3], to[3], t);
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

function parseRgba(rgba: string): [number, number, number, number] {
  const m = rgba.match(/[\d.]+/g);
  if (!m || m.length < 4) return [0, 0, 0, 0];
  return [
    parseFloat(m[0]),
    parseFloat(m[1]),
    parseFloat(m[2]),
    parseFloat(m[3]),
  ];
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

interface VoiceOrbProps {
  state: OrbState;
  micAnalyser: AnalyserNode | null;
  playbackAnalyser: AnalyserNode | null;
  reducedMotion: boolean;
  onToggleMic: () => void;
}

const CANVAS_SIZE = 200;
const DPR = typeof window !== "undefined" ? Math.min(window.devicePixelRatio, 2) : 1;
const BASE_RADIUS = 60;
const NUM_RINGS = 5;

export function VoiceOrb({
  state,
  micAnalyser,
  playbackAnalyser,
  reducedMotion,
  onToggleMic,
}: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);

  // Smoothed animation values
  const currentColors = useRef({
    core: parseRgba(STATE_COLORS.disconnected.core),
    glow: parseRgba(STATE_COLORS.disconnected.glow),
    ring: parseRgba(STATE_COLORS.disconnected.ring),
  });
  const currentScale = useRef(1);
  const rotationRef = useRef(0);

  // Frequency data buffers
  const micDataRef = useRef<Uint8Array | null>(null);
  const playbackDataRef = useRef<Uint8Array | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = CANVAS_SIZE * DPR;
    const h = CANVAS_SIZE * DPR;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);

    // --- Get frequency data ---
    let avgAmplitude = 0;
    const activeAnalyser =
      state === "listening" ? micAnalyser :
      state === "speaking" ? playbackAnalyser :
      null;

    if (activeAnalyser) {
      const bufLen = activeAnalyser.frequencyBinCount;
      const dataRef = state === "listening" ? micDataRef : playbackDataRef;
      if (!dataRef.current || dataRef.current.length !== bufLen) {
        dataRef.current = new Uint8Array(bufLen);
      }
      activeAnalyser.getByteFrequencyData(dataRef.current);

      let sum = 0;
      for (let i = 0; i < bufLen; i++) {
        sum += dataRef.current[i];
      }
      avgAmplitude = sum / bufLen / 255; // 0..1
    }

    // --- Lerp colors toward target ---
    const target = STATE_COLORS[state];
    const lerpSpeed = reducedMotion ? 1 : 0.08;

    const targetCore = parseRgba(target.core);
    const targetGlow = parseRgba(target.glow);
    const targetRing = parseRgba(target.ring);

    currentColors.current.core = currentColors.current.core.map(
      (v, i) => lerp(v, targetCore[i], lerpSpeed),
    ) as [number, number, number, number];
    currentColors.current.glow = currentColors.current.glow.map(
      (v, i) => lerp(v, targetGlow[i], lerpSpeed),
    ) as [number, number, number, number];
    currentColors.current.ring = currentColors.current.ring.map(
      (v, i) => lerp(v, targetRing[i], lerpSpeed),
    ) as [number, number, number, number];

    const coreColor = lerpColor([0, 0, 0, 0], currentColors.current.core, 1);
    const glowColor = lerpColor([0, 0, 0, 0], currentColors.current.glow, 1);
    const ringColor = lerpColor([0, 0, 0, 0], currentColors.current.ring, 1);

    // --- Target scale based on state ---
    let targetScale = 1;
    if (state === "listening" || state === "speaking") {
      targetScale = 1 + avgAmplitude * 0.35;
    } else if (state === "idle" && !reducedMotion) {
      // Gentle breathing
      targetScale = 1 + Math.sin(Date.now() / 1500) * 0.04;
    } else if (state === "connecting" && !reducedMotion) {
      targetScale = 1 + Math.sin(Date.now() / 800) * 0.06;
    }

    currentScale.current = lerp(
      currentScale.current,
      targetScale,
      reducedMotion ? 1 : 0.12,
    );

    const radius = BASE_RADIUS * DPR * currentScale.current;

    // --- Rotation for connecting state ---
    if (state === "connecting" && !reducedMotion) {
      rotationRef.current += 0.015;
    }

    // --- Draw outer glow ---
    if (!reducedMotion) {
      const glowGradient = ctx.createRadialGradient(cx, cy, radius * 0.5, cx, cy, radius * 2);
      glowGradient.addColorStop(0, glowColor);
      glowGradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glowGradient;
      ctx.fillRect(0, 0, w, h);
    }

    // --- Draw rings ---
    const freqData = (state === "listening" ? micDataRef : playbackDataRef).current;

    for (let i = NUM_RINGS - 1; i >= 0; i--) {
      const ringRadius = radius * (1 + (i + 1) * 0.18);

      // Per-ring amplitude from frequency bands
      let ringAmp = 0;
      if (freqData && (state === "listening" || state === "speaking")) {
        const bandSize = Math.floor(freqData.length / NUM_RINGS);
        const start = i * bandSize;
        let bandSum = 0;
        for (let j = start; j < start + bandSize && j < freqData.length; j++) {
          bandSum += freqData[j];
        }
        ringAmp = bandSum / bandSize / 255;
      }

      const ringScale = reducedMotion ? 1 : 1 + ringAmp * 0.15;
      const finalRadius = ringRadius * ringScale;
      const opacity = (0.6 - i * 0.1) * (0.3 + ringAmp * 0.7);

      ctx.save();
      ctx.translate(cx, cy);
      if (state === "connecting" && !reducedMotion) {
        ctx.rotate(rotationRef.current + i * 0.3);
      }

      ctx.beginPath();
      ctx.arc(0, 0, finalRadius, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.globalAlpha = Math.max(0.08, opacity);
      ctx.lineWidth = 1.5 * DPR;
      ctx.stroke();

      ctx.restore();
    }

    // --- Draw core circle ---
    ctx.globalAlpha = 1;
    const coreGradient = ctx.createRadialGradient(
      cx, cy, 0,
      cx, cy, radius,
    );
    coreGradient.addColorStop(0, coreColor);
    coreGradient.addColorStop(1, "rgba(0,0,0,0)");

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = coreGradient;
    ctx.fill();

    // --- Inner highlight ---
    const highlightGradient = ctx.createRadialGradient(
      cx - radius * 0.2,
      cy - radius * 0.2,
      0,
      cx,
      cy,
      radius * 0.8,
    );
    highlightGradient.addColorStop(0, "rgba(255,255,255,0.08)");
    highlightGradient.addColorStop(1, "rgba(255,255,255,0)");

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.8, 0, Math.PI * 2);
    ctx.fillStyle = highlightGradient;
    ctx.fill();
  }, [state, micAnalyser, playbackAnalyser, reducedMotion]);

  // Animation loop
  useEffect(() => {
    if (reducedMotion) {
      // Draw once, no animation loop
      draw();
      return;
    }

    let running = true;
    const loop = () => {
      if (!running) return;
      draw();
      animFrameRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [draw, reducedMotion]);

  // Redraw on state change even in reduced motion
  useEffect(() => {
    if (reducedMotion) {
      draw();
    }
  }, [state, reducedMotion, draw]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        onToggleMic();
      }
    },
    [onToggleMic],
  );

  return (
    <section className="orb-section" aria-label="Voice controls">
      <div
        className="orb-container"
        role="img"
        aria-label={STATE_LABELS[state]}
        tabIndex={0}
        onClick={onToggleMic}
        onKeyDown={handleKeyDown}
      >
        <canvas
          ref={canvasRef}
          className="orb-canvas"
          width={CANVAS_SIZE * DPR}
          height={CANVAS_SIZE * DPR}
          style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
          aria-hidden="true"
        />
      </div>
      <p className="orb-state-label" aria-hidden="true">
        {state === "disconnected" && "Not connected"}
        {state === "connecting" && "Connecting\u2026"}
        {state === "idle" && "Tap orb to speak"}
        {state === "listening" && "Listening\u2026"}
        {state === "speaking" && "Wit is speaking\u2026"}
      </p>
    </section>
  );
}
