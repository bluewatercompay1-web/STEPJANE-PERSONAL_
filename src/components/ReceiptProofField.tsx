import React, { useRef, useState } from 'react';
import { Link2, Trash2, UploadCloud } from 'lucide-react';
import { compressImageToDataUrl, isValidHttpUrl } from '../lib/format';
import { LIMITS } from '../types';

export interface CompressedProofImage {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

interface ReceiptProofFieldProps {
  proofUrl: string;
  onChangeProofUrl: (url: string) => void;
  proofImage: CompressedProofImage | null;
  onChangeProofImage: (img: CompressedProofImage | null) => void;
  existingImageNotice?: boolean;
}

export const ReceiptProofField: React.FC<ReceiptProofFieldProps> = ({
  proofUrl,
  onChangeProofUrl,
  proofImage,
  onChangeProofImage,
  existingImageNotice = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProcessing(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      onChangeProofImage(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la foto.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const urlInvalid = proofUrl.trim().length > 0 && !isValidHttpUrl(proofUrl);

  return (
    <div className="space-y-5">
      {/* File Upload Dropzone */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-slate-700">
          Foto del comprobante (opcional si usas enlace)
        </label>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
          id="proof-file-input"
        />

        {proofImage ? (
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={proofImage.dataUrl}
              alt="Vista previa del comprobante"
              className="h-32 w-auto rounded-xl object-contain border border-slate-200 bg-white"
            />
            <div className="flex-1 text-center sm:text-left space-y-2">
              <p className="text-sm font-medium text-slate-900">
                Foto lista y optimizada
              </p>
              <p className="text-xs text-slate-500">
                Se guardará de forma segura junto al comprobante.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cambiar foto
                </button>
                <button
                  type="button"
                  onClick={() => onChangeProofImage(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-medium text-[#BE123C] hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Quitar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={processing}
            className="w-full py-7 px-4 border border-dashed border-slate-300 rounded-2xl bg-slate-50/60 hover:bg-slate-100/70 hover:border-slate-400 transition-colors flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
          >
            <UploadCloud className="w-6 h-6 text-slate-500" />
            <span className="text-sm font-medium text-slate-900">
              {processing
                ? 'Optimizando imagen...'
                : existingImageNotice
                  ? 'Subir nueva foto para reemplazar la actual'
                  : 'Seleccionar archivo de comprobante'}
            </span>
            <span className="text-xs text-slate-500">
              JPG, PNG o WebP · se comprime automáticamente para cargar rápido
            </span>
          </button>
        )}

        {error && (
          <p role="alert" className="text-xs text-[#BE123C] font-medium">
            {error}
          </p>
        )}
      </div>

      {/* External Link */}
      <div className="space-y-1.5">
        <label
          htmlFor="proof-url-input"
          className="block text-xs font-medium text-slate-700"
        >
          O pega el enlace del comprobante (Google Drive, foto en línea, etc.)
        </label>
        <div className="relative">
          <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="proof-url-input"
            type="url"
            value={proofUrl}
            onChange={(e) => onChangeProofUrl(e.target.value)}
            placeholder="https://drive.google.com/..."
            maxLength={LIMITS.URL_MAX}
            className={`w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white border rounded-xl focus:outline-none ${
              urlInvalid
                ? 'border-[#BE123C] focus:border-[#BE123C]'
                : 'border-slate-200 focus:border-slate-400'
            }`}
          />
        </div>
        {urlInvalid && (
          <p className="text-xs text-[#BE123C]">
            Ingresa un enlace válido que comience con https:// o http://
          </p>
        )}
      </div>
    </div>
  );
};
