import { useCallback, useRef } from "react";
import { SAMPLE_RATE, base64ToArrayBuffer, int16ToFloat32 } from "../lib/audio";

interface UseAudioPlaybackReturn {
  playChunk: (base64: string) => void;
  /** AnalyserNode for playback visualization (created on first chunk). */
  analyserRef: React.RefObject<AnalyserNode | null>;
  /** Whether audio is currently being played back. */
  isSpeaking: () => boolean;
}

export function useAudioPlayback(): UseAudioPlaybackReturn {
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const scheduledTimeRef = useRef(0);
  const lastChunkTimeRef = useRef(0);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
      ctxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;

      scheduledTimeRef.current = 0;
    }
    return { ctx: ctxRef.current, analyser: analyserRef.current! };
  }, []);

  const playChunk = useCallback(
    (base64: string) => {
      const { ctx, analyser } = ensureContext();

      const arrayBuf = base64ToArrayBuffer(base64);
      const int16 = new Int16Array(arrayBuf);
      const float32 = int16ToFloat32(int16);

      const buffer = ctx.createBuffer(1, float32.length, SAMPLE_RATE);
      buffer.getChannelData(0).set(float32);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(analyser);

      const now = ctx.currentTime;
      const startAt = Math.max(now, scheduledTimeRef.current);
      src.start(startAt);
      scheduledTimeRef.current = startAt + buffer.duration;
      lastChunkTimeRef.current = Date.now();
    },
    [ensureContext],
  );

  const isSpeaking = useCallback((): boolean => {
    // Consider "speaking" if we've played audio in the last 500ms
    // or if scheduled audio is still pending
    const ctx = ctxRef.current;
    if (!ctx) return false;
    const hasScheduled = scheduledTimeRef.current > ctx.currentTime;
    const recentChunk = Date.now() - lastChunkTimeRef.current < 500;
    return hasScheduled || recentChunk;
  }, []);

  return { playChunk, analyserRef, isSpeaking };
}
