import { useCallback, useRef, useState } from "react";
import {
  SAMPLE_RATE,
  CHUNK_SAMPLES,
  float32ToInt16,
  arrayBufferToBase64,
} from "../lib/audio";

interface UseAudioCaptureOptions {
  onChunk: (base64: string) => void;
}

interface UseAudioCaptureReturn {
  startMic: () => Promise<void>;
  stopMic: () => void;
  isMicActive: boolean;
  /** AnalyserNode for voice orb visualization (null when mic is off). */
  analyserRef: React.RefObject<AnalyserNode | null>;
}

export function useAudioCapture(
  opts: UseAudioCaptureOptions,
): UseAudioCaptureReturn {
  const [isMicActive, setIsMicActive] = useState(false);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const onChunkRef = useRef(opts.onChunk);
  onChunkRef.current = opts.onChunk;

  const startMic = useCallback(async () => {
    if (streamRef.current) return; // Already active

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        sampleRate: SAMPLE_RATE,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });
    streamRef.current = stream;

    const ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
    audioCtxRef.current = ctx;

    const source = ctx.createMediaStreamSource(stream);

    // AnalyserNode for visualization
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    source.connect(analyser);
    analyserRef.current = analyser;

    // ScriptProcessor for PCM16 chunks
    const processor = ctx.createScriptProcessor(CHUNK_SAMPLES, 1, 1);
    processor.onaudioprocess = (e) => {
      const float32 = e.inputBuffer.getChannelData(0);
      const int16 = float32ToInt16(float32);
      const b64 = arrayBufferToBase64(int16.buffer);
      onChunkRef.current(b64);
    };
    processorRef.current = processor;

    analyser.connect(processor);
    processor.connect(ctx.destination); // Required for onaudioprocess to fire

    setIsMicActive(true);
  }, []);

  const stopMic = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    setIsMicActive(false);
  }, []);

  return { startMic, stopMic, isMicActive, analyserRef };
}
