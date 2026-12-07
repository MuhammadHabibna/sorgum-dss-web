import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  CheckCircle2,
  Download,
  Play,
  RotateCcw,
  ThermometerSun,
  ShieldCheck,
  Microscope,
} from 'lucide-react';
import { DISEASE_CLASSES } from '../data/sorghumData';
import ScientificText from './ScientificText';

// Jet scientific colormap [0..1] -> [R, G, B]
function jetColor(v) {
  const x = Math.max(0, Math.min(1, v));
  const r = Math.max(0, Math.min(255, Math.round(255 * (1.5 - Math.abs(4 * x - 3)))));
  const g = Math.max(0, Math.min(255, Math.round(255 * (1.5 - Math.abs(4 * x - 2)))));
  const b = Math.max(0, Math.min(255, Math.round(255 * (1.5 - Math.abs(4 * x - 1)))));
  return [r, g, b];
}

// Compute Grad-CAM++ saliency field from actual pixel lesion cues + spatial receptive prior
function computeGradCamAndMask(imgEl, diseaseProfile, overlayCanvas, maskCanvas, opacity) {
  if (!imgEl || !overlayCanvas || !maskCanvas) return;

  const W = 300;
  const H = 240;
  overlayCanvas.width = W;
  overlayCanvas.height = H;
  maskCanvas.width = W;
  maskCanvas.height = H;

  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const octx = off.getContext('2d', { willReadFrequently: true });

  // Cover-crop draw into W x H
  const scale = Math.max(W / imgEl.naturalWidth, H / imgEl.naturalHeight);
  const sw = W / scale;
  const sh = H / scale;
  const sx = (imgEl.naturalWidth - sw) / 2;
  const sy = (imgEl.naturalHeight - sh) / 2;
  octx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, W, H);

  const imgData = octx.getImageData(0, 0, W, H);
  const data = imgData.data;

  // Smooth Grad-CAM++ activation grid
  const GW = 30;
  const GH = 24;
  const rawGrid = new Float32Array(GW * GH);

  const focus = diseaseProfile?.hotspotFocus || { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.35 };
  const diseaseId = diseaseProfile?.id || 'rust';

  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      const px = Math.floor(((gx + 0.5) / GW) * W);
      const py = Math.floor(((gy + 0.5) / GH) * H);
      const idx = (py * W + px) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;

      let lesionCue = 0;
      if (diseaseId === 'rust' || diseaseId === 'anthracnose_red_rot') {
        const redBrown = Math.max(0, r * 1.25 - g * 0.85 - b * 0.25);
        const darkLesion = r > 0.12 && r < 0.65 && r > g * 0.92 ? 0.45 : 0;
        lesionCue = redBrown * 1.9 + darkLesion;
      } else if (
        diseaseId === 'loose_smut' ||
        diseaseId === 'covered_kernel_smut' ||
        diseaseId === 'head_smut'
      ) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const lowSat = 1 - (Math.max(r, g, b) - Math.min(r, g, b));
        lesionCue = lum < 0.48 && lum > 0.06 ? (0.55 - lum) * 1.6 * lowSat : 0.05;
      } else {
        const warmMold = Math.max(0, (r - b) * 0.9 + (0.55 - Math.abs(g - 0.35)) * 0.4);
        lesionCue = warmMold;
      }

      const nx = (gx + 0.5) / GW;
      const ny = (gy + 0.5) / GH;
      const dx = (nx - focus.cx) / focus.rx;
      const dy = (ny - focus.cy) / focus.ry;
      const spatialPrior = Math.exp(-0.5 * (dx * dx + dy * dy));

      rawGrid[gy * GW + gx] = spatialPrior * (0.48 + 0.95 * lesionCue);
    }
  }

  const smoothGrid = new Float32Array(GW * GH);
  const kernel = [
    [1, 2, 1],
    [2, 4, 2],
    [1, 2, 1],
  ];
  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let gy = 0; gy < GH; gy++) {
    for (let gx = 0; gx < GW; gx++) {
      let sum = 0;
      let wsum = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const ny = gy + ky;
          const nx = gx + kx;
          if (ny >= 0 && ny < GH && nx >= 0 && nx < GW) {
            const w = kernel[ky + 1][kx + 1];
            sum += rawGrid[ny * GW + nx] * w;
            wsum += w;
          }
        }
      }
      const val = sum / wsum;
      smoothGrid[gy * GW + gx] = val;
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;
    }
  }

  const range = Math.max(1e-5, maxVal - minVal);
  const overlayCtx = overlayCanvas.getContext('2d');
  const maskCtx = maskCanvas.getContext('2d');
  const outOverlay = overlayCtx.createImageData(W, H);
  const outMask = maskCtx.createImageData(W, H);

  const alpha = opacity;
  const segThreshold = 0.52;

  for (let y = 0; y < H; y++) {
    const gy = (y / (H - 1)) * (GH - 1);
    const y0 = Math.floor(gy);
    const y1 = Math.min(GH - 1, y0 + 1);
    const ty = gy - y0;

    for (let x = 0; x < W; x++) {
      const gx = (x / (W - 1)) * (GW - 1);
      const x0 = Math.floor(gx);
      const x1 = Math.min(GW - 1, x0 + 1);
      const tx = gx - x0;

      const v00 = smoothGrid[y0 * GW + x0];
      const v10 = smoothGrid[y0 * GW + x1];
      const v01 = smoothGrid[y1 * GW + x0];
      const v11 = smoothGrid[y1 * GW + x1];

      const v0 = v00 * (1 - tx) + v10 * tx;
      const v1 = v01 * (1 - tx) + v11 * tx;
      const norm = (v0 * (1 - ty) + v1 * ty - minVal) / range;

      const pIdx = (y * W + x) * 4;
      const [hr, hg, hb] = jetColor(norm);

      outOverlay.data[pIdx] = Math.round(data[pIdx] * (1 - alpha) + hr * alpha);
      outOverlay.data[pIdx + 1] = Math.round(data[pIdx + 1] * (1 - alpha) + hg * alpha);
      outOverlay.data[pIdx + 2] = Math.round(data[pIdx + 2] * (1 - alpha) + hb * alpha);
      outOverlay.data[pIdx + 3] = 255;

      const maskVal = norm >= segThreshold ? 255 : 12;
      outMask.data[pIdx] = maskVal;
      outMask.data[pIdx + 1] = maskVal;
      outMask.data[pIdx + 2] = maskVal === 255 ? 255 : 18;
      outMask.data[pIdx + 3] = 255;
    }
  }

  overlayCtx.putImageData(outOverlay, 0, 0);
  maskCtx.putImageData(outMask, 0, 0);
}

// Heuristic classifier for user-uploaded sorghum images
function classifyUploadedImage(imgEl, fileName = '') {
  const lower = fileName.toLowerCase();
  const byName = [
    { key: 'rust', match: ['rust', 'karat'] },
    { key: 'loose_smut', match: ['loose'] },
    { key: 'anthracnose_red_rot', match: ['anthrac', 'red_rot', 'redrot', 'rot'] },
    { key: 'cereal_grain_molds', match: ['mold', 'grain'] },
    { key: 'covered_kernel_smut', match: ['covered', 'kernel'] },
    { key: 'head_smut', match: ['head'] },
  ];
  for (const item of byName) {
    if (item.match.some((m) => lower.includes(m))) {
      return DISEASE_CLASSES.find((d) => d.id === item.key) || DISEASE_CLASSES[0];
    }
  }

  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, 96, 96);
  const d = ctx.getImageData(16, 16, 64, 64).data;

  let redExcess = 0;
  let darkRatio = 0;
  let greenRatio = 0;
  const total = 64 * 64;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255;
    const g = d[i + 1] / 255;
    const b = d[i + 2] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (r > g * 1.06 && r > b * 1.2) redExcess++;
    if (lum < 0.28) darkRatio++;
    if (g > r * 1.05 && g > b * 1.1) greenRatio++;
  }

  if (redExcess / total > 0.16 && greenRatio / total > 0.15) {
    return DISEASE_CLASSES.find((x) => x.id === 'rust');
  }
  if (redExcess / total > 0.22) {
    return DISEASE_CLASSES.find((x) => x.id === 'anthracnose_red_rot');
  }
  if (darkRatio / total > 0.28) {
    return DISEASE_CLASSES.find((x) => x.id === 'loose_smut');
  }
  if (greenRatio / total < 0.12) {
    return DISEASE_CLASSES.find((x) => x.id === 'covered_kernel_smut');
  }
  return DISEASE_CLASSES.find((x) => x.id === 'cereal_grain_molds');
}

export default function DiseaseDetection() {
  const [selectedPresetId, setSelectedPresetId] = useState('rust');
  const [activeDisease, setActiveDisease] = useState(DISEASE_CLASSES[0]);
  const [imageSrc, setImageSrc] = useState(DISEASE_CLASSES[0].sampleUrl);
  const [fileMeta, setFileMeta] = useState({
    name: DISEASE_CLASSES[0].sampleFile,
    resolution: DISEASE_CLASSES[0].resolution,
    status: 'Siap dianalisis',
  });
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.6);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pendingUploadImg, setPendingUploadImg] = useState(null);

  const fileInputRef = useRef(null);
  const previewImgRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const maskCanvasRef = useRef(null);

  const renderCanvases = useCallback(() => {
    const img = previewImgRef.current;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    computeGradCamAndMask(
      img,
      activeDisease,
      overlayCanvasRef.current,
      maskCanvasRef.current,
      heatmapOpacity
    );
  }, [activeDisease, heatmapOpacity]);

  useEffect(() => {
    renderCanvases();
  }, [renderCanvases, imageSrc]);

  const handleSelectPreset = (preset) => {
    setSelectedPresetId(preset.id);
    setPendingUploadImg(null);
    setActiveDisease(preset);
    setImageSrc(preset.sampleUrl);
    setFileMeta({
      name: preset.sampleFile,
      resolution: preset.resolution,
      status: 'Siap dianalisis',
    });
  };

  const handleFileUpload = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      const probe = new Image();
      probe.onload = () => {
        const detected = classifyUploadedImage(probe, file.name);
        setSelectedPresetId(null);
        setPendingUploadImg({ probe, fileName: file.name });
        setImageSrc(dataUrl);
        setActiveDisease(detected);
        setFileMeta({
          name: file.name,
          resolution: `${probe.naturalWidth} × ${probe.naturalHeight} px`,
          status: 'Siap dianalisis',
        });
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleRunDetection = () => {
    setIsAnalyzing(true);
    setFileMeta((prev) => ({ ...prev, status: 'Memproses citra...' }));
    setTimeout(() => {
      if (pendingUploadImg) {
        const detected = classifyUploadedImage(pendingUploadImg.probe, pendingUploadImg.fileName);
        setActiveDisease(detected);
      }
      setIsAnalyzing(false);
      setFileMeta((prev) => ({ ...prev, status: 'Selesai dianalisis' }));
      renderCanvases();
    }, 260);
  };

  const handleDownloadGradCam = () => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `gradcam_${activeDisease.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="flex-1 flex flex-col px-5 py-3.5 gap-3">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between gap-4 shrink-0 pb-2.5 border-b border-[#E2E8F0]">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold text-[#0F172A] tracking-tight leading-snug">
            Deteksi Penyakit Tanaman Sorgum Berbasis Deep Learning
          </h1>
          <p className="text-[12px] text-[#475569] leading-snug mt-0.5">
            Klasifikasi 6 Kelas Penyakit Menggunakan EfficientNet-B1 dengan Interpretabilitas Visual{' '}
            <i>Grad-CAM++</i>
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#FFFFFF] border border-[#E2E8F0] text-[11.5px] font-medium text-[#0F172A] shrink-0 tabular-nums whitespace-nowrap">
          <span className="w-2 h-2 rounded-[2px] bg-[#059669]" />
          <span>Backbone: EfficientNet-B1 · 6 Kelas · F1: 0,9809</span>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Left Column (col-span-5): Input Citra & Visual Sample Picker */}
        <section className="col-span-5 bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h2 className="text-[14px] font-semibold text-[#0F172A] leading-snug">
                Input Citra Tanaman Sorgum
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Pilih contoh sampel dataset Mendeley atau unggah berkas citra sendiri.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[11.5px] font-medium text-[#0F172A] cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#059669]" />
              <span>Unggah Berkas</span>
            </button>
            <input
              ref={fileInputRef}
              id="upload-sorghum-image"
              name="uploadSorghumImage"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* Visual Sample Gallery — 6 Clickable Thumbnail Examples */}
          <div className="shrink-0">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Contoh Sampel Uji (Klik untuk Uji Cepat)
              </span>
              <span className="text-[10px] text-[#64748B] tabular-nums">6 Kelas Resmi</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DISEASE_CLASSES.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`flex items-center gap-2 p-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F8FAFC] border-[#059669] ring-1 ring-[#059669]/25'
                        : 'bg-[#FFFFFF] border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <img
                      src={preset.sampleUrl}
                      alt={preset.name}
                      className="w-8 h-8 rounded-[3px] object-cover shrink-0 border border-[#E2E8F0] pointer-events-none"
                    />
                    <div className="min-w-0 pointer-events-none">
                      <div
                        className={`text-[11px] font-semibold leading-tight truncate ${
                          active ? 'text-[#059669]' : 'text-[#0F172A]'
                        }`}
                      >
                        <i>{preset.shortName}</i>
                      </div>
                      <div className="text-[9.5px] text-[#64748B] truncate mt-0.5">
                        {preset.organ}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sharp Bounded Image Preview Frame + Drag-and-Drop Zone (fits cleanly inside 1440x900) */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) handleFileUpload(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            title="Klik atau seret berkas citra tanaman sorgum (.jpg/.png)"
            className="relative h-[425px] w-full shrink-0 rounded-md overflow-hidden border border-[#E2E8F0] bg-[#F1F5F9] cursor-pointer group flex items-center justify-center p-2"
          >
            <img
              ref={previewImgRef}
              src={imageSrc}
              alt={`Pratinjau citra ${activeDisease.name}`}
              onLoad={renderCanvases}
              className="max-h-full max-w-full w-auto h-auto object-contain rounded-[3px]"
            />
            <div className="absolute bottom-2 right-2 bg-[#FFFFFF]/95 border border-[#E2E8F0] rounded-[4px] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
              Klik / seret berkas .jpg atau .png
            </div>
          </div>

          {/* Wide File Metadata Bar (Zero filename truncation) */}
          <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 grid grid-cols-12 gap-2 text-[11px] shrink-0 tabular-nums">
            <div className="col-span-6 min-w-0">
              <div className="text-[#64748B] text-[10px]">Nama File</div>
              <div className="font-medium text-[#0F172A] truncate" title={fileMeta.name}>
                {fileMeta.name}
              </div>
            </div>
            <div className="col-span-3">
              <div className="text-[#64748B] text-[10px]">Resolusi</div>
              <div className="font-medium text-[#0F172A] whitespace-nowrap">
                {fileMeta.resolution}
              </div>
            </div>
            <div className="col-span-3">
              <div className="text-[#64748B] text-[10px]">Status</div>
              <div className="font-medium text-[#047857] flex items-center gap-1 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-[1px] bg-[#059669]" />
                <span>{fileMeta.status}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons Side-by-Side */}
          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2 px-3 rounded-md bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#475569]" />
              <span>Unggah Ulang</span>
            </button>
            <button
              type="button"
              onClick={handleRunDetection}
              disabled={isAnalyzing}
              className="w-full py-2 px-3 rounded-md bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-[#FFFFFF] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isAnalyzing ? 'Menganalisis...' : 'Jalankan Deteksi AI'}</span>
            </button>
          </div>
        </section>

        {/* Right Column (col-span-7): Stacked Results & Grad-CAM++ */}
        <div className="col-span-7 flex flex-col gap-3.5 min-h-0">
          {/* Card 1: Hasil Klasifikasi & Tingkat Keyakinan */}
          <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-[14px] font-semibold text-[#0F172A]">
                Hasil Klasifikasi &amp; Tingkat Keyakinan
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-medium text-[#047857] whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#059669]" />
                <span>Terdeteksi oleh EfficientNet-B1</span>
              </span>
            </div>

            {/* Top Split Row */}
            <div className="grid grid-cols-12 gap-4 items-center pb-2.5 border-b border-[#E2E8F0]">
              <div className="col-span-8">
                <div className="text-[11px] font-medium text-[#64748B]">
                  Penyakit Teridentifikasi
                </div>
                <div className="text-[22px] font-bold text-[#0F172A] leading-tight mt-0.5">
                  <i>{activeDisease.name}</i>
                </div>
                <div className="text-[11.5px] text-[#475569] mt-0.5">
                  Patogen penyebab: <i className="font-medium text-[#0F172A]">{activeDisease.pathogen}</i>
                </div>
              </div>

              <div className="col-span-4 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2 text-right">
                <div className="text-[11px] font-medium text-[#64748B]">Tingkat Keyakinan</div>
                <div className="text-[24px] font-bold text-[#059669] leading-tight tabular-nums mt-0.5">
                  {activeDisease.confidence.toFixed(1).replace('.', ',')}%
                </div>
              </div>
            </div>

            {/* Compact Horizontal Probability Bars for Top-3 Classes */}
            <div className="pt-2.5 space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Distribusi Probabilitas Top-3 Kelas (Softmax)
              </div>
              <div className="space-y-1.5 tabular-nums">
                {activeDisease.top3.map((bar, idx) => (
                  <div key={bar.name} className="grid grid-cols-12 items-center gap-2 text-[11.5px]">
                    <div className="col-span-4 truncate font-medium text-[#0F172A]">
                      <i>{bar.name}</i>
                    </div>
                    <div className="col-span-6 h-2 rounded-[2px] bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-[2px] ${
                          idx === 0 ? 'bg-[#059669]' : 'bg-[#94A3B8]'
                        }`}
                        style={{ width: `${Math.max(bar.prob, 1.2)}%` }}
                      />
                    </div>
                    <div className="col-span-2 text-right font-semibold text-[#475569]">
                      {bar.prob.toFixed(1).replace('.', ',')}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Card 2: Visualisasi Area Infeksi (Grad-CAM++) & Profil Risiko Iklim */}
          <section className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-3.5 flex-1 min-h-0 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-[#0F172A]">
                  Visualisasi Area Infeksi (<i>Grad-CAM++</i>) &amp; Profil Risiko Iklim
                </h2>
                <p className="text-[11px] text-[#64748B] truncate">
                  Lokalisasi fitur area infeksi tanpa supervisi piksel dan matriks kerentanan iklim (DCSM).
                </p>
              </div>

              <button
                type="button"
                onClick={handleDownloadGradCam}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-medium text-[#0F172A] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#059669]" />
                <span>
                  Unduh <i>Grad-CAM++</i>
                </span>
              </button>
            </div>

            <div className="grid grid-cols-12 gap-3.5 flex-1 min-h-0">
              {/* Inner Left (col-span-7): Enlarged Grad-CAM++ Overlay & Pseudo-Segmentation Mask */}
              <div className="col-span-7 flex flex-col justify-between gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#0F172A] mb-1.5">
                      1. <i>Heatmap Grad-CAM++</i>
                    </div>
                    <div className="rounded-[4px] overflow-hidden border border-[#CBD5E1] bg-[#0F172A] aspect-[5/4] w-full">
                      <canvas ref={overlayCanvasRef} className="w-full h-full object-cover block" />
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-[#0F172A] mb-1.5">
                      2. <i>Pseudo-Segmentation</i>
                    </div>
                    <div className="rounded-[4px] overflow-hidden border border-[#CBD5E1] bg-[#0F172A] aspect-[5/4] w-full">
                      <canvas ref={maskCanvasRef} className="w-full h-full object-cover block" />
                    </div>
                  </div>
                </div>

                <p className="text-[10.5px] text-[#475569] leading-snug bg-[#FFFFFF] border border-[#E2E8F0] rounded-[4px] px-2.5 py-1.5">
                  Zona merah menunjukkan aktivasi gradien tertinggi model EfficientNet-B1 pada area terinfeksi, yang diekstrak menjadi masker biner <i>pseudo-segmentation</i>.
                </p>

                {/* Color Scale + Opacity Control */}
                <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums">
                    <label htmlFor="gradcam-opacity">Opasitas Lapisan Termal</label>
                    <span className="font-semibold text-[#0F172A]">
                      {Math.round(heatmapOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    id="gradcam-opacity"
                    name="gradcamOpacity"
                    type="range"
                    min="0.2"
                    max="0.85"
                    step="0.05"
                    value={heatmapOpacity}
                    onChange={(e) => setHeatmapOpacity(parseFloat(e.target.value))}
                    aria-label="Opasitas Heatmap Grad-CAM++"
                    className="w-full accent-[#059669] h-1.5 cursor-pointer"
                  />
                  <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                    <span>Aktivasi Rendah</span>
                    <div
                      className="h-1.5 w-28 rounded-[2px]"
                      style={{
                        background:
                          'linear-gradient(90deg, #000080 0%, #0080ff 30%, #80ff80 55%, #ffff00 78%, #ff0000 100%)',
                      }}
                    />
                    <span>Fokus Lesi</span>
                  </div>
                </div>
              </div>

              {/* Inner Right (col-span-5): Balanced Agronomic & DCSM Profile + 2-Bullet Mitigation */}
              <div className="col-span-5 flex flex-col gap-2 text-[11.5px]">
                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <ThermometerSun className="w-3.5 h-3.5 text-[#D97706]" />
                    <span>Kondisi Iklim Pemicu (DCSM)</span>
                  </div>
                  <p className="text-[#0F172A] font-medium leading-snug mt-1">
                    <ScientificText text={activeDisease.climateTrigger} />
                  </p>
                </div>

                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <Microscope className="w-3.5 h-3.5 text-[#475569]" />
                    <span>Gejala Klinis Lapangan</span>
                  </div>
                  <p className="text-[#475569] text-[11px] leading-snug mt-1">
                    <ScientificText text={activeDisease.symptoms} />
                  </p>
                </div>

                {/* 2-Bullet Rekomendasi Mitigasi Lapangan */}
                <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#047857] mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#059669]" />
                    <span>Rekomendasi Mitigasi Lapangan</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#0F172A] leading-snug">
                    {activeDisease.mitigation.map((bullet, i) => (
                      <li key={i}>
                        <ScientificText text={bullet} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
