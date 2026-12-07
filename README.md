# SorghumAI — Decision Support System (SRRI Jawa Timur)

Sistem Pendukung Keputusan (*Decision Support System*) berbasis kecerdasan buatan multimodal (*Late Fusion*) untuk pemetaan wilayah prioritas pengembangan sorgum di **38 Kabupaten/Kota Provinsi Jawa Timur** serta deteksi penyakit daun sorgum berbasis *Deep Learning*.

## Arsitektur Sistem

1. **Modul Spasial & Tabular (`Dashboard SRRI`)**
   - **Prediksi Kerentanan Pangan (`srr_score`):** *XGBoost* dengan skema evaluasi *Leave-One-Year-Out Cross-Validation (LOYO-CV)* periode 2020–2024 (`ROC-AUC: 0,9077`, `Akurasi: 89,47%`).
   - **Heterogenitas Spasial:** *Multiscale Geographically Weighted Regression (MGWR)* ($R^2$: `84%–92%`).
   - **Klasterisasi Wilayah:** *K-Means++* ($K = 3$) membagi 38 kabupaten/kota ke dalam zona **Pilot Sorgum Utama** (5 wilayah), **Waspada/Transisi** (15 wilayah), dan **Lumbung Pangan** (18 wilayah).

2. **Modul Citra Penyakit Daun (`Deteksi Penyakit`)**
   - **Klasifikasi 6 Kelas Penyakit:** *EfficientNet-B1* dengan *two-stage fine-tuning* pada 7.167 citra daun/malai sorgum (`Akurasi: 98,98%`, `F1-Score: 0,9809`, `ROC-AUC: 0,9900`).
   - **Interpretabilitas Visual:** Lokalisasi area lesi menggunakan *Grad-CAM++* dan *Pseudo-Segmentation*.

3. **Integrasi Multimodal *Late Fusion* (`SRRI`)**
   - Memadukan `srr_score` ($\alpha = 0,6$) dan *Weighted Economic Loss Score* / `WELS` ($\beta = 0,4$) berbasis *Disease-Climate Susceptibility Matrix (DCSM)* untuk menghasilkan peringkat **Sorghum Readiness & Risk Index (SRRI)**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```
