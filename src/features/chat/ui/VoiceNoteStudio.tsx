'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Mic,
  MonitorSpeaker,
  Send,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { axiosInstance } from '@/lib/api';
import { isProtectedChatAssetUrl, toAxiosAssetPath } from '../utils/messageFormat';

const audioBlobCache = new Map<string, string>();
const audioPendingCache = new Map<string, Promise<string | null>>();

async function fetchAuthenticatedAudioBlob(resolvedUrl: string): Promise<string | null> {
  if (!isProtectedChatAssetUrl(resolvedUrl)) return resolvedUrl;
  const cached = audioBlobCache.get(resolvedUrl);
  if (cached) return cached;

  const inflight = audioPendingCache.get(resolvedUrl);
  if (inflight) return inflight;

  const task = axiosInstance
    .get<Blob>(toAxiosAssetPath(resolvedUrl), { responseType: 'blob' })
    .then((res) => {
      if (res.data && res.data.size > 0) {
        const objectUrl = URL.createObjectURL(res.data);
        audioBlobCache.set(resolvedUrl, objectUrl);
        return objectUrl;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      audioPendingCache.delete(resolvedUrl);
    });

  audioPendingCache.set(resolvedUrl, task);
  return task;
}

/**
 * Downsamples Float32 PCM chunks and writes a standard 16-bit mono WAV file.
 * Unlike Chrome MediaRecorder WebM blobs (which omit EBML duration headers and show 0:00/0:00),
 * WAV carries an exact byte-length duration header and plays reliably on Chrome, Safari,
 * Firefox, Edge, iOS, Android, and Flutter audioplayers.
 */
export function encodePcmChunksToWav(
  chunks: Float32Array[],
  inputSampleRate: number,
  targetSampleRate = 22050,
): Blob {
  let totalLength = 0;
  for (const c of chunks) totalLength += c.length;
  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const ratio =
    inputSampleRate > targetSampleRate ? inputSampleRate / targetSampleRate : 1;
  const finalRate = ratio > 1 ? targetSampleRate : inputSampleRate;
  const outLength = Math.max(1, Math.floor(merged.length / ratio));
  const samples = new Int16Array(outLength);

  for (let i = 0; i < outLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(merged.length, Math.max(start + 1, Math.floor((i + 1) * ratio)));
    let sum = 0;
    for (let j = start; j < end; j += 1) {
      sum += merged[j];
    }
    const avg = sum / (end - start);
    const clamped = Math.max(-1, Math.min(1, avg));
    samples[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }

  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, finalRate, true);
  view.setUint32(28, finalRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let writeOffset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    view.setInt16(writeOffset, samples[i], true);
    writeOffset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function ResilientChatAudio({
  src,
  durationSec,
}: {
  src: string;
  durationSec?: number | null;
}) {
  const isProtected = src.includes('/chat/files/') || src.includes('/api/chat/files/');
  const [state, setState] = useState<{
    forSrc: string;
    blobUrl: string | null;
    loading: boolean;
    failed: boolean;
  }>(() => ({
    forSrc: src,
    blobUrl: audioBlobCache.get(src) ?? null,
    loading: isProtected && !audioBlobCache.has(src),
    failed: false,
  }));

  useEffect(() => {
    if (!src || !isProtected) return;
    if (audioBlobCache.has(src)) return;

    let active = true;
    void fetchAuthenticatedAudioBlob(src).then((blobUrl) => {
      if (!active) return;
      if (blobUrl) {
        setState({ forSrc: src, blobUrl, loading: false, failed: false });
      } else {
        setState({ forSrc: src, blobUrl: null, loading: false, failed: true });
      }
    });
    return () => {
      active = false;
    };
  }, [src, isProtected]);

  const current =
    state.forSrc === src
      ? state
      : {
          forSrc: src,
          blobUrl: audioBlobCache.get(src) ?? null,
          loading: isProtected && !audioBlobCache.has(src),
          failed: false,
        };

  const audioSrc = current.blobUrl ?? (isProtected ? '' : src);

  if (current.loading) {
    return (
      <div className="mb-1.5 flex items-center gap-2 rounded-xl bg-black/5 px-3 py-2 text-[11px] text-[#54656F] dark:bg-white/10 dark:text-[#AEBAC1]">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#008069]" />
        <span>Loading voice note…</span>
      </div>
    );
  }

  if (current.failed || !audioSrc) {
    return (
      <div className="mb-1.5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
        <Volume2 className="h-3.5 w-3.5 shrink-0" />
        <span>
          Voice note audio unavailable
          {durationSec ? ` (${durationSec}s)` : ''}
        </span>
      </div>
    );
  }

  return (
    <div className="mb-1.5 w-64 max-w-full">
      <audio
        controls
        preload="metadata"
        src={audioSrc}
        onError={() => {
          if (!current.blobUrl) {
            void fetchAuthenticatedAudioBlob(src).then((blobUrl) => {
              if (blobUrl) {
                setState({ forSrc: src, blobUrl, loading: false, failed: false });
              } else {
                setState({ forSrc: src, blobUrl: null, loading: false, failed: true });
              }
            });
          } else {
            setState({ forSrc: src, blobUrl: null, loading: false, failed: true });
          }
        }}
        className="h-10 w-full"
      />
    </div>
  );
}

export type VoiceCaptureMode = 'mic' | 'mic_and_system';

export function VoiceRecorderBar({
  disabled,
  onSendVoiceFile,
  onClose,
}: {
  disabled?: boolean;
  onSendVoiceFile: (file: File, durationSec: number) => Promise<void>;
  onClose: () => void;
}) {
  const [captureMode, setCaptureMode] = useState<VoiceCaptureMode>('mic');
  const [phase, setPhase] = useState<'ready' | 'recording' | 'preview' | 'sending'>('ready');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [level, setLevel] = useState(0);
  const [peakSeen, setPeakSeen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [micDevices, setMicDevices] = useState<Array<{ deviceId: string; label: string }>>([]);
  const [selectedMicId, setSelectedMicId] = useState<string>('');
  const recordedBlobRef = useRef<Blob | null>(null);
  const recordedExtRef = useRef<{ ext: string; mime: string }>({ ext: 'wav', mime: 'audio/wav' });
  const durationRef = useRef(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const backupRecorderRef = useRef<MediaRecorder | null>(null);
  const backupChunksRef = useRef<Blob[]>([]);
  const streamsRef = useRef<MediaStream[]>([]);
  const pcmChunksRef = useRef<Float32Array[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);

  const refreshMicDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices
        .filter((d) => d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Microphone ${idx + 1}`,
        }));
      setMicDevices(inputs);
    } catch {
      // Ignore permission-gated enumeration errors
    }
  };

  useEffect(() => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    let active = true;
    void navigator.mediaDevices
      .enumerateDevices()
      .then((devices) => {
        if (!active) return;
        const inputs = devices
          .filter((d) => d.kind === 'audioinput')
          .map((d, idx) => ({
            deviceId: d.deviceId,
            label: d.label || `Microphone ${idx + 1}`,
          }));
        setMicDevices(inputs);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const stopStreamsAndAudioGraph = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      if (backupRecorderRef.current && backupRecorderRef.current.state !== 'inactive') {
        backupRecorderRef.current.stop();
      }
    } catch {}
    backupRecorderRef.current = null;
    try {
      processorRef.current?.disconnect();
    } catch {}
    processorRef.current = null;

    for (const s of streamsRef.current) {
      s.getTracks().forEach((t) => t.stop());
    }
    streamsRef.current = [];

    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => null);
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopStreamsAndAudioGraph();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startRecording = async (mode: VoiceCaptureMode) => {
    setError(null);
    setPeakSeen(false);
    setElapsedSec(0);
    durationRef.current = 0;
    pcmChunksRef.current = [];
    backupChunksRef.current = [];
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    recordedBlobRef.current = null;

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      let micStream: MediaStream;
      try {
        micStream = await navigator.mediaDevices.getUserMedia({
          audio: selectedMicId
            ? {
                deviceId: { exact: selectedMicId },
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              }
            : {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
        });
      } catch {
        // Fallback to unconstrained audio (fixes Bluetooth/stereo-only Windows microphones)
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      void refreshMicDevices();
      const activeStreams: MediaStream[] = [micStream];

      let systemStream: MediaStream | null = null;
      if (mode === 'mic_and_system' && navigator.mediaDevices.getDisplayMedia) {
        try {
          systemStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: true,
          });
          // Drop video track immediately — we only want the system/tab audio track
          systemStream.getVideoTracks().forEach((vt) => vt.stop());
          if (systemStream.getAudioTracks().length === 0) {
            setError(
              'No system/tab audio track was shared — check "Share tab/system audio" in the prompt. Recording Mic only.',
            );
          } else {
            activeStreams.push(systemStream);
          }
        } catch {
          setError('System audio share was cancelled — recording Microphone only.');
        }
      }

      streamsRef.current = activeStreams;

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtxCtor();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      const mixer = ctx.createGain();
      mixer.gain.value = 1.0;

      const micSource = ctx.createMediaStreamSource(micStream);
      const micGain = ctx.createGain();
      micGain.gain.value = 1.25;
      micSource.connect(micGain);
      micGain.connect(mixer);

      if (systemStream && systemStream.getAudioTracks().length > 0) {
        const sysOnly = new MediaStream(systemStream.getAudioTracks());
        const sysSource = ctx.createMediaStreamSource(sysOnly);
        const sysGain = ctx.createGain();
        sysGain.gain.value = 0.9;
        sysSource.connect(sysGain);
        sysGain.connect(mixer);
      }

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      mixer.connect(analyser);

      // Parallel MediaRecorder backup in case a browser throttles ScriptProcessorNode
      if (typeof MediaRecorder !== 'undefined' && typeof ctx.createMediaStreamDestination === 'function') {
        try {
          const dest = ctx.createMediaStreamDestination();
          mixer.connect(dest);
          const preferredMime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(
            (m) => MediaRecorder.isTypeSupported(m),
          );
          const mr = preferredMime
            ? new MediaRecorder(dest.stream, { mimeType: preferredMime })
            : new MediaRecorder(dest.stream);
          mr.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              backupChunksRef.current.push(ev.data);
            }
          };
          mr.start(250);
          backupRecorderRef.current = mr;
        } catch {
          // Optional fallback only
        }
      }

      // Capture raw Float32 PCM chunks directly -> exact WAV duration header.
      // Use sub-audible gain (0.00001, NOT 0) so Chromium never optimizes away the graph branch.
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentSink = ctx.createGain();
      silentSink.gain.value = 0.00001;
      mixer.connect(processor);
      processor.connect(silentSink);
      silentSink.connect(ctx.destination);
      processorRef.current = processor;

      processor.onaudioprocess = (ev) => {
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        pcmChunksRef.current.push(copy);
      };

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const pollLevel = () => {
        analyser.getByteTimeDomainData(freqData);
        let maxDev = 0;
        for (let i = 0; i < freqData.length; i += 1) {
          const dev = Math.abs(freqData[i] - 128) / 128;
          if (dev > maxDev) maxDev = dev;
        }
        const normalized = Math.min(1, maxDev * 3.2);
        setLevel(normalized);
        if (normalized > 0.03) setPeakSeen(true);
        rafRef.current = requestAnimationFrame(pollLevel);
      };
      rafRef.current = requestAnimationFrame(pollLevel);

      setPhase('recording');
      timerRef.current = setInterval(() => {
        durationRef.current += 1;
        setElapsedSec(durationRef.current);
      }, 1000);
    } catch {
      stopStreamsAndAudioGraph();
      setError(
        'Microphone blocked or unavailable. Allow Mic in Chrome site settings (lock icon) & Windows Privacy → Microphone.',
      );
      setPhase('ready');
    }
  };

  const stopRecordingToPreview = () => {
    const sampleRate = audioCtxRef.current?.sampleRate || 44100;
    const chunks = pcmChunksRef.current;
    const backupChunks = [...backupChunksRef.current];
    const backupMime = backupRecorderRef.current?.mimeType || 'audio/webm';
    stopStreamsAndAudioGraph();

    let pcmMax = 0;
    for (let c = 0; c < chunks.length; c += 1) {
      const ch = chunks[c];
      for (let i = 0; i < ch.length; i += 32) {
        const a = Math.abs(ch[i]);
        if (a > pcmMax) pcmMax = a;
      }
    }

    if (chunks.length > 0 && (pcmMax > 0.0002 || backupChunks.length === 0)) {
      const wavBlob = encodePcmChunksToWav(chunks, sampleRate, 22050);
      recordedBlobRef.current = wavBlob;
      recordedExtRef.current = { ext: 'wav', mime: 'audio/wav' };
      const url = URL.createObjectURL(wavBlob);
      setPreviewUrl(url);
      setPhase('preview');
      return;
    }

    if (backupChunks.length > 0) {
      const cleanMime = backupMime.split(';')[0] || 'audio/webm';
      const fallbackBlob = new Blob(backupChunks, { type: cleanMime });
      recordedBlobRef.current = fallbackBlob;
      recordedExtRef.current = {
        ext: cleanMime.includes('mp4') ? 'm4a' : 'webm',
        mime: cleanMime,
      };
      const url = URL.createObjectURL(fallbackBlob);
      setPreviewUrl(url);
      setPhase('preview');
      return;
    }

    setError(
      'No audio was captured. Pick another microphone above or check Windows Sound Input / Chrome Mic permission.',
    );
    setPhase('ready');
  };

  const handleSend = async () => {
    const blob = recordedBlobRef.current;
    if (!blob) return;
    setPhase('sending');
    try {
      const { ext, mime } = recordedExtRef.current;
      const file = new File([blob], `voice-note-${Date.now()}.${ext}`, {
        type: mime,
      });
      await onSendVoiceFile(file, Math.max(1, durationRef.current || elapsedSec));
      onClose();
    } catch {
      setError('Voice upload failed. Check connection and try again.');
      setPhase('preview');
    }
  };

  const handleDiscard = () => {
    stopStreamsAndAudioGraph();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    recordedBlobRef.current = null;
    onClose();
  };

  return (
    <div
      data-testid="voice-recorder-bar"
      className="mx-3 mb-2 rounded-2xl border border-[#C5EFC0] bg-white p-3 shadow-sm sm:mx-5 dark:border-[#005C4B] dark:bg-[#182229]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={phase === 'recording' || phase === 'sending'}
            onClick={() => setCaptureMode('mic')}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              captureMode === 'mic'
                ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                : 'bg-[#F0F2F5] text-[#54656F] dark:bg-[#202C33] dark:text-[#AEBAC1]'
            }`}
          >
            <Mic className="h-3 w-3" />
            <span>Mic Only</span>
          </button>
          <button
            type="button"
            disabled={phase === 'recording' || phase === 'sending'}
            onClick={() => setCaptureMode('mic_and_system')}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
              captureMode === 'mic_and_system'
                ? 'bg-[#008069] text-white dark:bg-[#00A884] dark:text-[#0B141A]'
                : 'bg-[#F0F2F5] text-[#54656F] dark:bg-[#202C33] dark:text-[#AEBAC1]'
            }`}
          >
            <MonitorSpeaker className="h-3 w-3" />
            <span>Mic + System Audio</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleDiscard}
          aria-label="Close voice recorder"
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Discard</span>
        </button>
      </div>

      {phase === 'ready' && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-[11px] text-[#54656F] dark:text-[#AEBAC1]">
              {captureMode === 'mic_and_system'
                ? 'Records your microphone mixed with shared tab/system audio as lossless WAV.'
                : 'Records your microphone with echo cancellation & noise suppression as WAV.'}
            </p>
            {micDevices.length > 0 && (
              <select
                aria-label="Select microphone input"
                value={selectedMicId}
                onChange={(e) => setSelectedMicId(e.target.value)}
                className="max-w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 outline-none focus:border-[#008069] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="">Default System Microphone</option>
                {micDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => void startRecording(captureMode)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Start Recording</span>
          </button>
        </div>
      )}

      {phase === 'recording' && (
        <div className="mt-2.5 flex items-center gap-3">
          <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-rose-500" />
          <span className="shrink-0 font-mono text-xs font-bold text-[#111B21] dark:text-[#E9EDEF]">
            0:{String(elapsedSec).padStart(2, '0')}
          </span>
          {/* Live audio level bars */}
          <div
            aria-label="Microphone audio level"
            className="flex h-6 flex-1 items-center gap-1"
          >
            {[0.15, 0.25, 0.35, 0.5, 0.65, 0.8, 0.9, 0.7, 0.55, 0.4, 0.3, 0.2].map(
              (mult, idx) => {
                const h = Math.max(20, Math.min(100, Math.round(level * 100 * (0.6 + mult))));
                return (
                  <span
                    key={idx}
                    className="w-1.5 rounded-full bg-[#008069] transition-all duration-75 dark:bg-[#00A884]"
                    style={{ height: `${h}%` }}
                  />
                );
              },
            )}
          </div>
          {elapsedSec >= 2 && !peakSeen && (
            <span className="hidden text-[10px] font-semibold text-amber-600 sm:inline">
              No voice detected — check mic!
            </span>
          )}
          <button
            type="button"
            onClick={stopRecordingToPreview}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <Square className="h-3 w-3" />
            <span>Stop</span>
          </button>
        </div>
      )}

      {(phase === 'preview' || phase === 'sending') && previewUrl && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
          <audio controls preload="metadata" src={previewUrl} className="h-9 min-w-[200px] flex-1" />
          <button
            type="button"
            disabled={phase === 'sending'}
            onClick={() => void handleSend()}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#008069] px-4 py-2 text-xs font-semibold text-white hover:bg-[#017561] disabled:opacity-50 dark:bg-[#00A884] dark:text-[#0B141A]"
          >
            {phase === 'sending' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            <span>Send ({Math.max(1, elapsedSec)}s)</span>
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          {error}
        </p>
      )}
    </div>
  );
}
