'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sticker,
  Trash2,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { circleApi } from '../services/circle.api';
import type {
  CircleSearchUser,
  CustomStickerItem,
  LocationSuggestionItem,
} from '../types/chat.types';
import {
  buildSafeGoogleMapsUrl,
  isValidCoords,
  parseCoordinatesOrMapUrl,
} from '../utils/locationUtils';

/* -------------------------------------------------------------------------- */
/* 1. STICKER STUDIO MODAL                                                    */
/* -------------------------------------------------------------------------- */

interface StickerCreatorModalProps {
  onClose: () => void;
  onCreatedAndSend: (sticker: CustomStickerItem) => void;
}

const STICKER_ACCENTS = ['#008069', '#4F46E5', '#E11D48', '#D97706', '#0EA5E9'];

export function StickerCreatorModal({
  onClose,
  onCreatedAndSend,
}: StickerCreatorModalProps) {
  const [label, setLabel] = useState('');
  const [caption, setCaption] = useState('');
  const [shape, setShape] = useState<'rounded' | 'circle' | 'badge'>('rounded');
  const [accent, setAccent] = useState(STICKER_ACCENTS[0]);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const renderPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 256;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);

    const drawOverlay = () => {
      ctx.restore();
      // Crisp white sticker border
      ctx.lineWidth = 8;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      if (shape === 'circle') {
        ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
      } else {
        const r = shape === 'badge' ? 48 : 34;
        ctx.roundRect(10, 10, size - 20, size - 20, r);
      }
      ctx.stroke();

      if (caption.trim()) {
        const text = caption.trim().slice(0, 24);
        ctx.font = 'bold 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(24, size - 54, size - 48, 36, 18);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(text, size / 2, size - 28);
      }
      setPreviewUrl(canvas.toDataURL('image/png'));
    };

    ctx.save();
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
    } else {
      const r = shape === 'badge' ? 48 : 34;
      ctx.roundRect(10, 10, size - 20, size - 20, r);
    }
    ctx.clip();

    if (sourceUrl) {
      const img = new Image();
      img.onload = () => {
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        drawOverlay();
      };
      img.src = sourceUrl;
    } else {
      ctx.fillStyle = `${accent}18`;
      ctx.fillRect(0, 0, size, size);
      ctx.font = '108px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚀', size / 2, size / 2 - 10);
      drawOverlay();
    }
  }, [accent, caption, shape, sourceUrl]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!previewUrl) return;
    setSaving(true);
    setError(null);
    try {
      const created = await circleApi.createSticker({
        label: label.trim() || caption.trim() || 'Custom Sticker',
        packName: 'My Stickers',
        imageUrl: previewUrl,
      });
      onCreatedAndSend(created);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save sticker.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sticker className="h-5 w-5 text-[#008069]" />
            <h3 className="text-base font-bold">Sticker Studio</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sticker studio"
            className="rounded-lg p-1 text-[#54656F] hover:bg-black/5 dark:text-[#AEBAC1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#EFECE6] bg-[#FAF8F5] p-4 dark:border-[#2A3942] dark:bg-[#111B21]">
          <canvas ref={canvasRef} className="h-36 w-36 rounded-2xl" />
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFDBD2] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33]">
            <ImagePlus className="h-3.5 w-3.5 text-[#008069]" />
            <span>{sourceUrl ? 'Replace image' : 'Choose photo for sticker'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleImagePick}
            />
          </label>
        </div>

        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Sticker title"
              className="rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Banner caption (optional)"
              className="rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['rounded', 'circle', 'badge'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setShape(s)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize ${
                    shape === s
                      ? 'bg-[#D9FDD3] text-[#008069] dark:bg-[#005C4B] dark:text-[#D9FDD3]'
                      : 'bg-[#F0F2F5] text-[#54656F] dark:bg-[#111B21] dark:text-[#AEBAC1]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {STICKER_ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  onClick={() => setAccent(c)}
                  style={{ backgroundColor: c }}
                  className={`h-5 w-5 rounded-full transition ${
                    accent === c ? 'ring-2 ring-offset-2 ring-slate-400' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#54656F] hover:bg-[#F0F2F5] dark:text-[#AEBAC1]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#008069] px-4 py-2 text-xs font-semibold text-white hover:bg-[#017561] disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save &amp; Send Sticker</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. FRONT / BACK LIVE CAMERA PHOTO & VIDEO MODAL                            */
/* -------------------------------------------------------------------------- */

interface CameraCaptureModalProps {
  onClose: () => void;
  onCaptureSend: (file: File, kind: 'IMAGE' | 'VIDEO', caption: string) => Promise<void>;
}

export function CameraCaptureModal({
  onClose,
  onCaptureSend,
}: CameraCaptureModalProps) {
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [captureMode, setCaptureMode] = useState<'photo' | 'video'>('photo');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopStream = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopStream();
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is unavailable in this browser context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode },
        audio: captureMode === 'video',
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError('Permission denied or no camera device detected.');
    }
  }, [captureMode, facingMode, stopStream]);

  useEffect(() => {
    const timer = !capturedFile
      ? window.setTimeout(() => {
          void startCamera();
        }, 0)
      : null;
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      stopStream();
    };
  }, [capturedFile, startCamera, stopStream]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  const takePhoto = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth || 720;
    canvas.height = vid.videoHeight || 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `camera-photo-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        setCapturedFile(file);
        setPreviewObjectUrl(URL.createObjectURL(file));
        stopStream();
      },
      'image/jpeg',
      0.9,
    );
  };

  const toggleVideoRecord = () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    if (!streamRef.current || typeof MediaRecorder === 'undefined') return;
    const recorder = new MediaRecorder(streamRef.current);
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const file = new File([blob], `camera-video-${Date.now()}.webm`, {
        type: 'video/webm',
      });
      setCapturedFile(file);
      setPreviewObjectUrl(URL.createObjectURL(file));
      stopStream();
    };
    recorderRef.current = recorder;
    setRecSeconds(0);
    setRecording(true);
    recorder.start();
    timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
  };

  const handleSend = async () => {
    if (!capturedFile || sending) return;
    setSending(true);
    try {
      await onCaptureSend(
        capturedFile,
        capturedFile.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
        caption.trim(),
      );
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#2A3942] bg-[#111B21] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-[#00A884]" />
            <span className="text-sm font-bold">Circle Camera</span>
            {recording && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
                {recSeconds}s
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!capturedFile && (
              <button
                type="button"
                onClick={() =>
                  setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))
                }
                aria-label="Switch camera front or back"
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
              >
                <RefreshCw className="h-3 w-3" />
                <span>{facingMode === 'user' ? 'Front' : 'Back'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close camera"
              className="rounded-full p-1 text-slate-300 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex aspect-video w-full items-center justify-center bg-black">
          {cameraError ? (
            <div className="px-6 text-center text-xs text-slate-300">{cameraError}</div>
          ) : capturedFile && previewObjectUrl ? (
            capturedFile.type.startsWith('video/') ? (
              <video src={previewObjectUrl} controls className="h-full w-full object-contain" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewObjectUrl} alt="Captured" className="h-full w-full object-contain" />
            )
          ) : (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="space-y-3 p-4">
          {capturedFile ? (
            <>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption..."
                className="w-full rounded-xl border border-white/15 bg-[#202C33] px-3 py-2 text-xs text-white outline-none focus:border-[#00A884]"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCapturedFile(null);
                    setPreviewObjectUrl(null);
                  }}
                  className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/10"
                >
                  Retake
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A884] px-4 py-2 text-xs font-bold text-[#0B141A] hover:bg-[#06CF9C] disabled:opacity-50"
                >
                  {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Send {capturedFile.type.startsWith('video/') ? 'Video' : 'Photo'}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
                <button
                  type="button"
                  onClick={() => setCaptureMode('photo')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    captureMode === 'photo' ? 'bg-white text-black' : 'text-slate-300'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" /> Photo
                </button>
                <button
                  type="button"
                  onClick={() => setCaptureMode('video')}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                    captureMode === 'video' ? 'bg-white text-black' : 'text-slate-300'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" /> Video
                </button>
              </div>

              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={captureMode === 'photo' ? takePhoto : toggleVideoRecord}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold shadow-lg transition disabled:opacity-40 ${
                  recording
                    ? 'bg-rose-500 text-white'
                    : 'bg-[#00A884] text-[#0B141A] hover:bg-[#06CF9C]'
                }`}
              >
                {captureMode === 'photo'
                  ? 'Capture Photo'
                  : recording
                    ? 'Stop Recording'
                    : 'Start Video'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. LOCATION SHARE MODAL                                                    */
/* -------------------------------------------------------------------------- */

const CAMPUS_LANDMARKS = [
  { label: 'Central Library', address: 'Knowledge Resource Center, Campus', lat: 21.1285, lng: 81.7662 },
  { label: 'Academic Block A', address: 'Main Lecture & Labs Wing', lat: 21.1292, lng: 81.7654 },
  { label: 'SAC Student Activity Center', address: 'Clubs, Cultural & Indoor Hall', lat: 21.1278, lng: 81.7671 },
  { label: 'Hostel Courtyard', address: 'Residential Campus Block', lat: 21.1269, lng: 81.768 },
];

export interface SharedLocationSubmitPayload {
  label: string;
  address?: string;
  lat: number;
  lng: number;
  isLive?: boolean;
  accuracyMeters?: number;
  source?: string;
  includeCurrentChannel: boolean;
  recipientUsers: CircleSearchUser[];
}

export function LocationShareModal({
  onClose,
  onShareLocation,
  currentChannelName,
  initialLocation,
  preselectedUsers,
}: {
  onClose: () => void;
  onShareLocation: (loc: SharedLocationSubmitPayload) => void | Promise<void>;
  currentChannelName?: string | null;
  initialLocation?: {
    label: string;
    address?: string;
    lat: number;
    lng: number;
    isLive?: boolean;
  } | null;
  preselectedUsers?: CircleSearchUser[];
}) {
  const [mode, setMode] = useState<'my' | 'search' | 'manual'>(
    initialLocation ? 'manual' : 'my',
  );
  const [label, setLabel] = useState(initialLocation?.label || 'Current Live Location');
  const [address, setAddress] = useState(initialLocation?.address || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLocation ? { lat: initialLocation.lat, lng: initialLocation.lng } : null,
  );
  const [isLive, setIsLive] = useState(Boolean(initialLocation?.isLive));
  const [accuracyMeters, setAccuracyMeters] = useState<number | undefined>(undefined);
  const [sourceTag, setSourceTag] = useState<string>(
    initialLocation?.isLive ? 'device_gps' : 'selected_pin',
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Global place search state ("all the other location")
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [placeResults, setPlaceResults] = useState<LocationSuggestionItem[]>([]);

  // Manual coordinates state
  const [manualLat, setManualLat] = useState(
    initialLocation ? String(initialLocation.lat) : '',
  );
  const [manualLng, setManualLng] = useState(
    initialLocation ? String(initialLocation.lng) : '',
  );

  // Multi-recipient selector ("send to any other person")
  const [includeCurrentChannel, setIncludeCurrentChannel] = useState(
    Boolean(currentChannelName) && !initialLocation && !(preselectedUsers?.length),
  );
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState<CircleSearchUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedRecipients, setSelectedRecipients] = useState<CircleSearchUser[]>(
    () => preselectedUsers ?? [],
  );
  const [sending, setSending] = useState(false);

  const selectLocationCoords = (item: {
    label: string;
    address?: string;
    lat: number;
    lng: number;
    isLive?: boolean;
    accuracyMeters?: number;
    source?: string;
  }) => {
    setCoords({ lat: item.lat, lng: item.lng });
    setManualLat(String(item.lat));
    setManualLng(String(item.lng));
    setLabel(item.label);
    setAddress(item.address || '');
    setIsLive(Boolean(item.isLive));
    setAccuracyMeters(item.accuracyMeters);
    setSourceTag(item.source || (item.isLive ? 'device_gps' : 'selected_pin'));
    setLocationError(null);
  };

  const detectApproxIpLocation = async (): Promise<boolean> => {
    // 1) Server-side IP geolocation lookup (never blocked by browser CORS/CSP/extensions)
    try {
      const serverLoc = await circleApi.detectMyLocation();
      if (serverLoc && isValidCoords(serverLoc.lat, serverLoc.lng)) {
        selectLocationCoords({
          label: serverLoc.label || 'My Current Location',
          address: serverLoc.address || 'Detected via network location',
          lat: Number(serverLoc.lat.toFixed(5)),
          lng: Number(serverLoc.lng.toFixed(5)),
          isLive: true,
          source: 'network_ip',
        });
        return true;
      }
    } catch {
      // Fall through to client IP lookup
    }

    // 2) Direct browser IP lookup fallback
    try {
      const controller = new AbortController();
      const t = window.setTimeout(() => controller.abort(), 4500);
      const res = await fetch('https://ipwho.is/', { signal: controller.signal }).finally(
        () => window.clearTimeout(t),
      );
      if (!res.ok) return false;
      const data = (await res.json()) as {
        success?: boolean;
        latitude?: number;
        longitude?: number;
        city?: string;
        region?: string;
        country?: string;
      };
      if (
        data.success !== false &&
        typeof data.latitude === 'number' &&
        typeof data.longitude === 'number' &&
        isValidCoords(data.latitude, data.longitude)
      ) {
        const area = [data.city, data.region, data.country].filter(Boolean).join(', ');
        selectLocationCoords({
          label: data.city ? `My Location (${data.city})` : 'My Current Location',
          address: area || 'Detected via network location',
          lat: Number(data.latitude.toFixed(5)),
          lng: Number(data.longitude.toFixed(5)),
          isLive: true,
          source: 'network_ip',
        });
        return true;
      }
    } catch {
      // Ignore IP lookup failure
    }
    return false;
  };

  const detectCurrentLocation = () => {
    setLocationError(null);
    setLocating(true);
    if (!navigator.geolocation) {
      void detectApproxIpLocation().then((ok) => {
        if (!ok) {
          setLocationError('Browser GPS unavailable. Search any place or enter coordinates below.');
        }
        setLocating(false);
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const acc = Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : undefined;
        let resolvedLabel = 'My Current Live Location';
        let resolvedAddr = 'Shared from device GPS';
        try {
          const rev = await circleApi.reverseLocation(lat, lng);
          if (rev?.label) resolvedLabel = rev.label;
          if (rev?.address) resolvedAddr = rev.address;
        } catch {
          // Keep GPS fallback label
        }
        selectLocationCoords({
          label: resolvedLabel,
          address: resolvedAddr,
          lat,
          lng,
          isLive: true,
          accuracyMeters: acc,
          source: 'device_gps',
        });
        setLocating(false);
      },
      async (err) => {
        const ok = await detectApproxIpLocation();
        if (!ok) {
          setLocationError(
            err.code === 1
              ? 'Location permission denied. Allow browser location or search any place below.'
              : 'Could not lock GPS signal. Try approximate network location, search any place, or enter coordinates.',
          );
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 15000 },
    );
  };

  // Debounced global location search (cities, streets, venues, landmarks, or Maps URLs)
  useEffect(() => {
    if (mode !== 'search') return;
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!active) return;
      const directCoords = parseCoordinatesOrMapUrl(placeQuery);
      if (directCoords) {
        try {
          const rev = await circleApi.reverseLocation(directCoords.lat, directCoords.lng);
          if (active) {
            setPlaceResults([
              {
                label: rev.label,
                address: rev.address,
                lat: directCoords.lat,
                lng: directCoords.lng,
                category: 'Coordinates / Map Link',
                source: 'coordinates',
              },
            ]);
          }
        } catch {
          if (active) {
            setPlaceResults([
              {
                label: `Pinned Spot (${directCoords.lat.toFixed(4)}, ${directCoords.lng.toFixed(4)})`,
                address: `${directCoords.lat}, ${directCoords.lng}`,
                lat: directCoords.lat,
                lng: directCoords.lng,
                category: 'Coordinates',
                source: 'coordinates',
              },
            ]);
          }
        }
        return;
      }

      setSearchingPlaces(true);
      try {
        const res = await circleApi.searchLocations(placeQuery, 8);
        if (active) setPlaceResults(res);
      } catch {
        if (active) {
          const ql = placeQuery.trim().toLowerCase();
          setPlaceResults(
            CAMPUS_LANDMARKS.filter(
              (c) =>
                !ql ||
                c.label.toLowerCase().includes(ql) ||
                c.address.toLowerCase().includes(ql),
            ),
          );
        }
      } finally {
        if (active) setSearchingPlaces(false);
      }
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [placeQuery, mode]);

  // Load peers for "Send to any person"
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      if (!active) return;
      setLoadingUsers(true);
      try {
        const users = await circleApi.searchUsers(userQuery.trim(), 16);
        if (active) setUserResults(users);
      } catch {
        if (active) setUserResults([]);
      } finally {
        if (active) setLoadingUsers(false);
      }
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [userQuery]);

  const applyManualCoordinates = () => {
    const lat = Number(manualLat);
    const lng = Number(manualLng);
    if (!isValidCoords(lat, lng)) {
      setLocationError('Enter valid latitude (-90..90) and longitude (-180..180).');
      return;
    }
    selectLocationCoords({
      label: label.trim() || `Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      address: address.trim() || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      isLive: false,
      source: 'manual_coords',
    });
  };

  const toggleRecipient = (u: CircleSearchUser) => {
    setSelectedRecipients((prev) =>
      prev.some((x) => x.id === u.id)
        ? prev.filter((x) => x.id !== u.id)
        : [...prev, u],
    );
  };

  const canSend =
    (Boolean(coords && isValidCoords(coords.lat, coords.lng)) ||
      (mode === 'search' && placeQuery.trim().length >= 2)) &&
    (includeCurrentChannel || selectedRecipients.length > 0) &&
    !sending;

  const handleConfirmSend = async () => {
    if (!canSend) return;
    setSending(true);
    try {
      let targetLat = coords?.lat;
      let targetLng = coords?.lng;
      let targetLabel = label.trim();
      let targetAddress = address.trim();
      let targetLive = isLive;
      let targetAcc = accuracyMeters;
      let targetSource = sourceTag;

      // If user typed a place in Search tab (e.g. "dhamtari") without clicking a dropdown item,
      // resolve its real coordinates instead of sending a stale/default campus pin.
      const typedPlace = mode === 'search' ? placeQuery.trim() : '';
      const isCampusDefault =
        targetLat !== undefined &&
        targetLng !== undefined &&
        Math.abs(targetLat - CAMPUS_LANDMARKS[0].lat) < 0.0002 &&
        Math.abs(targetLng - CAMPUS_LANDMARKS[0].lng) < 0.0002;
      if (
        typedPlace.length >= 2 &&
        (!targetLat ||
          !targetLng ||
          (isCampusDefault && targetLabel.toLowerCase() !== CAMPUS_LANDMARKS[0].label.toLowerCase()))
      ) {
        const directCoords = parseCoordinatesOrMapUrl(typedPlace);
        if (directCoords) {
          targetLat = directCoords.lat;
          targetLng = directCoords.lng;
          targetSource = 'coordinates';
          if (!targetLabel || targetLabel === CAMPUS_LANDMARKS[0].label) {
            targetLabel = `Pinned (${directCoords.lat.toFixed(4)}, ${directCoords.lng.toFixed(4)})`;
          }
          targetLive = false;
          targetAcc = undefined;
        } else {
          const hits = await circleApi.searchLocations(typedPlace, 1).catch(() => []);
          if (hits.length > 0) {
            targetLat = hits[0].lat;
            targetLng = hits[0].lng;
            targetLabel = hits[0].label || typedPlace;
            targetAddress = hits[0].address || targetAddress;
            targetSource = hits[0].source || 'nominatim';
            targetLive = false;
            targetAcc = undefined;
          } else {
            setLocationError(`Could not find coordinates for "${typedPlace}". Pick a result from the list or paste lat, lng.`);
            setSending(false);
            return;
          }
        }
      }

      if (targetLat === undefined || targetLng === undefined || !isValidCoords(targetLat, targetLng)) {
        setLocationError('Select a location pin or enter valid coordinates.');
        setSending(false);
        return;
      }

      await onShareLocation({
        label: targetLabel || (targetLive ? 'My Current Location' : 'Shared Location'),
        address: targetAddress,
        lat: targetLat,
        lng: targetLng,
        isLive: targetLive,
        accuracyMeters: targetAcc,
        source: targetSource,
        includeCurrentChannel,
        recipientUsers: selectedRecipients,
      });
      onClose();
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#DFDBD2] bg-white text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="shrink-0 flex items-center justify-between border-b border-[#EFECE6] px-5 pt-4 pb-3 dark:border-[#2A3942]">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <div>
              <h3 className="text-base font-bold leading-tight">Share Location</h3>
              <p className="text-[11px] text-[#667781] dark:text-[#8696A0]">
                Send your live GPS pin or any worldwide place to anyone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location modal"
            className="rounded-lg p-1 text-[#54656F] hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">

        {/* Mode Switcher */}
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl border border-[#EFECE6] bg-[#F7F8FA] p-1 dark:border-[#2A3942] dark:bg-[#111B21]">
          <button
            type="button"
            onClick={() => setMode('my')}
            className={`rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
              mode === 'my'
                ? 'bg-[#008069] text-white'
                : 'text-[#54656F] hover:bg-white/70 dark:text-[#AEBAC1] dark:hover:bg-[#202C33]'
            }`}
          >
            My Location
          </button>
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
              mode === 'search'
                ? 'bg-[#008069] text-white'
                : 'text-[#54656F] hover:bg-white/70 dark:text-[#AEBAC1] dark:hover:bg-[#202C33]'
            }`}
          >
            Any Place
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
              mode === 'manual'
                ? 'bg-[#008069] text-white'
                : 'text-[#54656F] hover:bg-white/70 dark:text-[#AEBAC1] dark:hover:bg-[#202C33]'
            }`}
          >
            Coords / Map Link
          </button>
        </div>

        {mode === 'my' && (
          <div className="mb-3 space-y-2">
            <button
              type="button"
              onClick={detectCurrentLocation}
              disabled={locating}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5EFC0] bg-[#ECF9F1] py-2.5 text-xs font-bold text-[#008069] hover:bg-[#D9FDD3] dark:border-[#005C4B] dark:bg-[#005C4B]/30 dark:text-[#D9FDD3] cursor-pointer"
            >
              {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
              <span>{locating ? 'Detecting Current Location…' : 'Use My Current Location (GPS / Network)'}</span>
            </button>
            <p className="text-[11px] text-[#667781] dark:text-[#8696A0]">
              Quick Campus Landmarks:
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {CAMPUS_LANDMARKS.map((spot) => (
                <button
                  key={spot.label}
                  type="button"
                  onClick={() => selectLocationCoords({ ...spot, isLive: false, source: 'landmark' })}
                  className="rounded-xl border border-[#EFECE6] px-2.5 py-2 text-left transition hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:hover:bg-[#111B21] cursor-pointer"
                >
                  <div className="truncate text-[11px] font-semibold">{spot.label}</div>
                  <div className="truncate text-[10px] text-[#667781]">{spot.address}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'search' && (
          <div className="mb-3 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#667781]" />
              <input
                type="text"
                value={placeQuery}
                onChange={(e) => setPlaceQuery(e.target.value)}
                placeholder="Search any city, street, cafe, or paste Google Maps URL / lat,lng..."
                className="w-full rounded-xl border border-[#DFDBD2] bg-[#F7F8FA] py-2 pl-8 pr-3 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
              />
            </div>
            <div className="max-h-40 space-y-1.5 overflow-y-auto">
              {searchingPlaces && (
                <div className="flex items-center gap-2 px-2 py-2 text-xs text-[#667781]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Searching worldwide locations…</span>
                </div>
              )}
              {!searchingPlaces && placeResults.length === 0 && (
                <p className="px-2 py-2 text-xs text-[#667781]">
                  No places matched. Try another query or enter coordinates under Coords / Map Link.
                </p>
              )}
              {placeResults.map((spot, idx) => (
                <button
                  key={`${spot.label}-${spot.lat}-${idx}`}
                  type="button"
                  onClick={() =>
                    selectLocationCoords({
                      label: spot.label,
                      address: spot.address,
                      lat: spot.lat,
                      lng: spot.lng,
                      isLive: false,
                      source: spot.source || 'nominatim',
                    })
                  }
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#EFECE6] px-3 py-2 text-left transition hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:hover:bg-[#111B21] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">{spot.label}</div>
                    <div className="truncate text-[10.5px] text-[#667781]">{spot.address}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#008069]">
                    {spot.lat.toFixed(3)}, {spot.lng.toFixed(3)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'manual' && (
          <div className="mb-3 space-y-2 rounded-2xl border border-[#EFECE6] bg-[#F7F8FA] p-3 dark:border-[#2A3942] dark:bg-[#111B21]">
            <input
              type="text"
              placeholder="Paste Google Maps / OpenStreetMap URL or 'lat, lng' (e.g. 28.6139, 77.2090)"
              onChange={(e) => {
                const parsed = parseCoordinatesOrMapUrl(e.target.value);
                if (parsed) {
                  setManualLat(String(parsed.lat));
                  setManualLng(String(parsed.lng));
                  selectLocationCoords({
                    label: label.trim() || `Pinned (${parsed.lat.toFixed(4)}, ${parsed.lng.toFixed(4)})`,
                    address: address.trim() || `${parsed.lat}, ${parsed.lng}`,
                    lat: parsed.lat,
                    lng: parsed.lng,
                    isLive: false,
                    source: 'map_link',
                  });
                }
              }}
              className="w-full rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#202C33]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                placeholder="Latitude (-90 to 90)"
                className="rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs outline-none dark:border-[#2A3942] dark:bg-[#202C33]"
              />
              <input
                type="number"
                step="any"
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                placeholder="Longitude (-180 to 180)"
                className="rounded-xl border border-[#DFDBD2] bg-white px-3 py-2 text-xs outline-none dark:border-[#2A3942] dark:bg-[#202C33]"
              />
            </div>
            <button
              type="button"
              onClick={applyManualCoordinates}
              className="rounded-xl bg-[#0F1D2E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-black cursor-pointer"
            >
              Set Pin Coordinates
            </button>
          </div>
        )}

        {locationError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-200">
            {locationError}
          </div>
        )}

        {/* Selected Pin Preview */}
        {coords && (
          <div className="mb-3 space-y-2 rounded-2xl border border-emerald-300/60 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                {isLive ? 'Live Current Pin' : 'Selected Location Pin'}
                {accuracyMeters !== undefined ? ` (±${accuracyMeters}m)` : ''}
              </span>
              <a
                href={buildSafeGoogleMapsUrl(coords.lat, coords.lng)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#008069] hover:underline"
              >
                Preview Map
              </a>
            </div>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Location title"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111B21]"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Address or meeting note (optional)"
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#111B21]"
            />
            <div className="font-mono text-[10.5px] text-slate-600 dark:text-slate-300">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </div>
          </div>
        )}

        {/* Recipient Picker: Current Chat + Any Other Person */}
        <div className="mb-3 space-y-2 rounded-2xl border border-[#EFECE6] p-3 dark:border-[#2A3942]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#667781]">
            Send To (Current Chat or Any Person)
          </p>
          {currentChannelName && (
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={includeCurrentChannel}
                onChange={(e) => setIncludeCurrentChannel(e.target.checked)}
              />
              <span>Current conversation ({currentChannelName})</span>
            </label>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#667781]" />
            <input
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search any person by name or @username..."
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#F7F8FA] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>
          {selectedRecipients.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedRecipients.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggleRecipient(u)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#008069]/15 px-2.5 py-1 text-[11px] font-semibold text-[#008069] cursor-pointer"
                >
                  <span>{u.fullName}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
          <div className="max-h-28 space-y-1 overflow-y-auto">
            {loadingUsers ? (
              <div className="flex items-center gap-2 px-2 py-1 text-xs text-[#667781]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading peers…</span>
              </div>
            ) : (
              userResults.slice(0, 8).map((u) => {
                const picked = selectedRecipients.some((x) => x.id === u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => toggleRecipient(u)}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                      picked
                        ? 'bg-[#ECF9F1] text-[#008069] dark:bg-[#005C4B]/30 dark:text-[#D9FDD3]'
                        : 'hover:bg-[#F0F2F5] dark:hover:bg-[#111B21]'
                    }`}
                  >
                    <span className="truncate font-medium">
                      {u.fullName} {u.username ? `(@${u.username})` : ''}
                    </span>
                    {picked && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
        </div>

        <div className="shrink-0 flex items-center justify-end gap-2 border-t border-[#EFECE6] bg-white px-5 py-3 dark:border-[#2A3942] dark:bg-[#202C33]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#DFDBD2] px-4 py-2 text-xs font-semibold hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:hover:bg-[#111B21] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={() => void handleConfirmSend()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#008069] px-4 py-2 text-xs font-bold text-white hover:bg-[#017561] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>
              {selectedRecipients.length > 0 && !includeCurrentChannel
                ? `Send to ${selectedRecipients.length} Person(s)`
                : selectedRecipients.length > 0
                  ? `Send to Chat + ${selectedRecipients.length} Person(s)`
                  : 'Send Location'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. CONTACT SHARE MODAL (ZERO EMAIL EXPOSURE)                               */
/* -------------------------------------------------------------------------- */

export function ContactShareModal({
  onClose,
  onShareContact,
}: {
  onClose: () => void;
  onShareContact: (contact: {
    userId: string;
    fullName: string;
    username: string;
    branch?: string | null;
    universityShortCode?: string | null;
  }) => void;
}) {
  const [query, setQuery] = useState('');
  const [peers, setPeers] = useState<CircleSearchUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const t = window.setTimeout(() => {
      setLoading(true);
      circleApi
        .searchUsers(query.trim(), 20)
        .then((rows) => {
          if (active) setPeers(rows);
        })
        .catch(() => {
          if (active) setPeers([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-sky-600" />
            <h3 className="text-base font-bold">Share Contact Card</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact share"
            className="rounded-lg p-1 text-[#54656F] hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mb-3 flex items-center gap-2 rounded-xl border border-[#DFDBD2] bg-[#FAF8F5] px-3 py-2 text-xs dark:border-[#2A3942] dark:bg-[#111B21]">
          <Search className="h-3.5 w-3.5 text-[#667781]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search peer by name or @username…"
            className="w-full bg-transparent outline-none"
          />
        </label>

        <div className="chat-scrollbar max-h-64 space-y-1.5 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-[#008069]" />
            </div>
          ) : peers.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#667781]">No matching peers found.</p>
          ) : (
            peers.map((peer) => (
              <button
                key={peer.id}
                type="button"
                onClick={() => {
                  onShareContact({
                    userId: peer.id,
                    fullName: peer.fullName,
                    username: peer.username,
                    branch: peer.branch,
                    universityShortCode: peer.university?.shortCode,
                  });
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#EFECE6] px-3 py-2 text-left hover:bg-[#F0F2F5] dark:border-[#2A3942] dark:hover:bg-[#111B21]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{peer.fullName}</div>
                  <div className="truncate text-[10.5px] text-[#667781]">
                    {peer.username ? `@${peer.username}` : 'Campus peer'}
                    {peer.university?.shortCode ? ` · ${peer.university.shortCode}` : ''}
                  </div>
                </div>
                <Send className="h-3.5 w-3.5 shrink-0 text-[#008069]" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. INTERACTIVE POLL CREATOR MODAL                                          */
/* -------------------------------------------------------------------------- */

export function PollCreatorModal({
  onClose,
  onCreatePoll,
}: {
  onClose: () => void;
  onCreatePoll: (payload: {
    question: string;
    options: string[];
    allowMultiple: boolean;
  }) => Promise<void>;
}) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validOptions = options.map((o) => o.trim()).filter(Boolean);
  const canSubmit = question.trim().length > 0 && validOptions.length >= 2 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onCreatePoll({
        question: question.trim(),
        options: validOptions,
        allowMultiple,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#DFDBD2] bg-white p-5 text-[#111B21] shadow-2xl dark:border-[#2A3942] dark:bg-[#202C33] dark:text-[#E9EDEF]">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-bold">Create Poll</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close poll creator"
            className="rounded-lg p-1 text-[#54656F] hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold">Question</label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question..."
              required
              className="w-full rounded-xl border border-[#DFDBD2] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold">Options</label>
              {options.length < 8 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#008069] hover:underline"
                >
                  <Plus className="h-3 w-3" /> Add option
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="min-w-0 flex-1 rounded-xl border border-[#DFDBD2] bg-[#FAF8F5] px-3 py-2 text-xs outline-none focus:border-[#008069] dark:border-[#2A3942] dark:bg-[#111B21]"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove option ${idx + 1}`}
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#EFECE6] px-3 py-2 text-xs dark:border-[#2A3942]">
            <span className="font-medium">Allow multiple answers</span>
            <button
              type="button"
              role="switch"
              aria-checked={allowMultiple}
              onClick={() => setAllowMultiple((v) => !v)}
              className={`flex h-5 w-9 items-center rounded-full p-0.5 transition ${
                allowMultiple ? 'justify-end bg-[#008069]' : 'justify-start bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
            </button>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-medium text-[#54656F] hover:bg-[#F0F2F5]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#008069] px-4 py-2 text-xs font-semibold text-white hover:bg-[#017561] disabled:opacity-45"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              <span>Post Poll</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
