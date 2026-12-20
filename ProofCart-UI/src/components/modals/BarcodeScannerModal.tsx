import { useCallback, useEffect, useRef, useState } from 'react';
import { Barcode, Camera, ImageUp, Loader2, X } from 'lucide-react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';
import { isValidBarcode } from '@/lib/format';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
}

const SUPPORTED_FORMATS = [
  'ean_13',
  'ean_8',
  'upc_a',
  'upc_e',
  'code_128',
  'code_39',
  'itf',
];

type NativeBarcodeDetector = {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
};

function createNativeDetector(): NativeBarcodeDetector | null {
  if (typeof window === 'undefined') return null;
  const Ctor = (
    window as unknown as {
      BarcodeDetector?: new (opts?: { formats?: string[] }) => NativeBarcodeDetector;
    }
  ).BarcodeDetector;
  if (!Ctor) return null;
  try {
    return new Ctor({ formats: SUPPORTED_FORMATS });
  } catch {
    try {
      return new Ctor();
    } catch {
      return null;
    }
  }
}

function normalizeDetectedCode(raw: string | undefined | null): string | null {
  const digits = String(raw || '').replace(/\D+/g, '');
  return isValidBarcode(digits) ? digits : null;
}

/**
 * Native <dialog> barcode scanner supporting:
 * 1. Live rear camera scanning (native BarcodeDetector API with @zxing/browser fallback)
 * 2. Decoding a barcode directly from an uploaded photo
 * 3. Manual 6-14 digit EAN/UPC entry
 */
export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zxingControlsRef = useRef<IScannerControls | null>(null);
  const rafRef = useRef<number | null>(null);
  const handledRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [scanningPhoto, setScanningPhoto] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try {
      zxingControlsRef.current?.stop();
    } catch {
      // Ignore cleanup errors
    }
    zxingControlsRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setStartingCamera(false);
  }, []);

  const finishWithBarcode = useCallback(
    (code: string) => {
      if (handledRef.current) return;
      handledRef.current = true;
      stopCamera();
      setStatusError(null);
      setManualCode('');
      onDetected(code);
    },
    [onDetected, stopCamera]
  );

  const startCamera = useCallback(async () => {
    stopCamera();
    handledRef.current = false;
    setStatusError(null);
    setStartingCamera(true);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStartingCamera(false);
      setStatusError(
        'Camera access is unavailable in this browser or context. Upload a barcode photo or type the digits below.'
      );
      return;
    }

    const nativeDetector = createNativeDetector();

    if (nativeDetector && videoRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        setStartingCamera(false);
        setCameraActive(true);

        const tick = async () => {
          if (handledRef.current || !streamRef.current || !videoRef.current) return;
          if (videoRef.current.readyState >= 2) {
            try {
              const found = await nativeDetector.detect(videoRef.current);
              for (const item of found) {
                const code = normalizeDetectedCode(item.rawValue);
                if (code) {
                  finishWithBarcode(code);
                  return;
                }
              }
            } catch {
              // Ignore transient frame decode errors
            }
          }
          rafRef.current = window.requestAnimationFrame(tick);
        };
        rafRef.current = window.requestAnimationFrame(tick);
        return;
      } catch (err) {
        stopCamera();
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or upload a barcode photo below.'
            : 'Could not start camera. Upload a barcode photo or type the barcode digits below.';
        setStatusError(msg);
        return;
      }
    }

    // Fallback: @zxing/browser for Firefox / Safari / desktop without BarcodeDetector
    try {
      const reader = new BrowserMultiFormatReader();
      if (!videoRef.current) {
        setStartingCamera(false);
        return;
      }
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (!result || handledRef.current) return;
          const code = normalizeDetectedCode(result.getText());
          if (code) finishWithBarcode(code);
        }
      );
      zxingControlsRef.current = controls;
      setStartingCamera(false);
      setCameraActive(true);
    } catch (err) {
      stopCamera();
      const msg =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Camera permission denied. Allow camera access or upload a barcode photo below.'
          : 'Could not start camera scanner. Upload a barcode photo or enter the barcode manually below.';
      setStatusError(msg);
    }
  }, [finishWithBarcode, stopCamera]);

  const handlePhotoSelect = async (file: File) => {
    setStatusError(null);
    setScanningPhoto(true);
    stopCamera();
    handledRef.current = false;

    const objectUrl = URL.createObjectURL(file);
    try {
      const nativeDetector = createNativeDetector();
      if (nativeDetector) {
        const bitmap = await createImageBitmap(file);
        try {
          const results = await nativeDetector.detect(bitmap);
          for (const item of results) {
            const code = normalizeDetectedCode(item.rawValue);
            if (code) {
              finishWithBarcode(code);
              return;
            }
          }
        } finally {
          bitmap.close();
        }
      }

      const reader = new BrowserMultiFormatReader();
      const decoded = await reader.decodeFromImageUrl(objectUrl);
      const code = normalizeDetectedCode(decoded?.getText());
      if (code) {
        finishWithBarcode(code);
        return;
      }
      setStatusError(
        'No 6–14 digit EAN/UPC barcode was found in that image. Try a clearer, well-lit close-up or enter the digits manually.'
      );
    } catch {
      setStatusError(
        'Could not decode a barcode from that photo. Ensure the barcode bars are sharp and horizontal, or type the digits below.'
      );
    } finally {
      URL.revokeObjectURL(objectUrl);
      setScanningPhoto(false);
    }
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      handledRef.current = false;
      setStatusError(null);
      if (!dialog.open) dialog.showModal();
      void startCamera();
    } else {
      stopCamera();
      if (dialog.open) dialog.close();
    }
    return () => {
      stopCamera();
    };
  }, [open, startCamera, stopCamera]);

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.replace(/\D+/g, '');
    if (!isValidBarcode(cleaned)) {
      setStatusError('Enter a valid 6–14 digit EAN/UPC barcode number.');
      return;
    }
    finishWithBarcode(cleaned);
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClose={handleClose}
      aria-labelledby="barcode-scanner-title"
      className="proofcart-dialog"
      style={{ maxWidth: 'min(520px, calc(100vw - 1.5rem))' }}
    >
      <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#4A47D5]">
              <Barcode className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="barcode-scanner-title" className="font-display text-[18px] font-bold text-ink leading-tight">
                Scan Product Barcode
              </h2>
              <p className="text-[12px] text-muted">
                Open Food Facts &amp; Open Beauty Facts + web fallback
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close barcode scanner"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-ink hover:bg-slate-100 transition-colors"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Camera preview */}
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 aspect-[4/3]">
            <video
              ref={videoRef}
              muted
              playsInline
              className="h-full w-full object-cover"
            />
            {cameraActive && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[46%] w-[78%] rounded-xl border-2 border-[#7C83FF] shadow-[0_0_0_9999px_rgba(15,23,42,0.38)]" />
                <span className="absolute bottom-3 rounded-full bg-slate-900/75 px-3 py-1 text-[12px] font-medium text-white backdrop-blur-sm">
                  Align barcode inside the box
                </span>
              </div>
            )}
            {(startingCamera || scanningPhoto) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/75 text-white">
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                <span className="text-[13px] font-medium">
                  {scanningPhoto ? 'Reading barcode from photo…' : 'Starting camera…'}
                </span>
              </div>
            )}
            {!cameraActive && !startingCamera && !scanningPhoto && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 px-4 text-center text-white">
                <Camera className="h-8 w-8 text-slate-300" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#525CEB] px-4 text-[13px] font-semibold text-white hover:bg-[#4340C8] transition-colors"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Retry camera</span>
                </button>
              </div>
            )}
          </div>

          {statusError && (
            <p role="alert" className="rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2.5 text-[12.5px] font-medium text-warning">
              {statusError}
            </p>
          )}

          {/* Upload barcode photo option */}
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void handlePhotoSelect(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanningPhoto}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#D7DAFE] bg-[#EEF0FF] px-4 text-[13.5px] font-semibold text-[#4A47D5] hover:bg-[#DFE3FE] transition-colors disabled:opacity-60"
            >
              <ImageUp className="h-4 w-4" aria-hidden="true" />
              <span>Upload barcode photo</span>
            </button>
            <button
              type="button"
              onClick={() => finishWithBarcode('8901030865279')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border bg-white px-3.5 text-[13px] font-semibold text-ink hover:bg-slate-50 transition-colors"
            >
              Try sample
            </button>
          </div>

          {/* Manual EAN/UPC input */}
          <form onSubmit={handleManualSubmit} className="flex items-center gap-2 border-t border-border pt-4">
            <label htmlFor="manual-barcode-input" className="sr-only">
              Enter 6 to 14 digit barcode number
            </label>
            <input
              id="manual-barcode-input"
              type="text"
              inputMode="numeric"
              pattern="\d{6,14}"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.replace(/\D+/g, '').slice(0, 14))}
              placeholder="Or type EAN/UPC digits (e.g. 8901030865279)"
              className="min-h-[42px] flex-1 min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-[16px] sm:text-[14px] text-ink placeholder:text-slate-400 focus:border-[#525CEB] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#525CEB] px-4 text-[13.5px] font-semibold text-white hover:bg-[#4340C8] transition-colors shrink-0"
            >
              Check
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
