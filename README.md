# Integrated Wood Pellet Plant & Biomass Power Plant Dashboard — Berau

Prototype frontend interaktif untuk **Board Executive Monitoring**, dibangun dengan React, TypeScript, Vite, dan CSS responsif.

## Menjalankan di VS Code

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal, biasanya `http://localhost:5173`.

Build produksi:

```bash
npm run typecheck
npm run build
npm run preview
```

## Revisi real-time v1.2

- Board Decision Frame dibuat sebagai narasi final tanpa disclaimer di dalam hero.
- Enam KPI utama sekarang diperbarui oleh satu engine proses yang saling terhubung:
  - Official Risk Coverage;
  - Wood Pellet Production;
  - Pellet Output Rate;
  - PLTBM Gross Power;
  - Exportable Surplus;
  - Pellet Quality Pass.
- Produksi harian bersifat kumulatif dan tidak turun saat output rate turun.
- Simulated clock bergerak 5 menit per tick dan reset harian/bulanan/tahunan diterapkan.
- Plant internal load mengikuti output pellet dan baseline 140 kWh/ton.
- PLTBM auxiliary load mengikuti gross load, raw-moisture effect, dan derating.
- Exportable surplus selalu diturunkan dari gross − auxiliary − pellet plant load − common load.
- Product moisture, quality pass, thermal load, raw-moisture, supplier status, dan equipment load bergerak secara sinkron.
- Pergantian skenario berlangsung bertahap, bukan lompatan angka instan.
- Ditambahkan **Live Process Pulse** untuk memperlihatkan keterkaitan feedstock, dryer, pellet plant, PLTBM, dan latency.
- CSV sekarang mengekspor seluruh stream utama yang tersinkron.

## Skenario interaktif

- `Normal Operation`
- `Supply Delay`
- `PLTBM Derating`
- `High Demand`

Kontrol tersedia untuk Live/Today/MTD/YTD, play/pause, refresh, kecepatan 1×/5×/20×, pengaturan threshold, detail KPI, filter supplier, action status, dan ekspor CSV.

## Basis simulasi

Baseline proyek mengikuti dokumen simulasi pengguna:

- Wood pellet 300.000 ton/tahun;
- 8.000 jam operasi/tahun;
- kebutuhan raw wood pellet plant 600.000 ton/tahun;
- wood waste PLTBM 209.527 ton/tahun;
- gross PLTBM 6,50 MWe;
- plant load baseline 5,25 MWe;
- specific electricity 140 kWh/ton;
- dryer thermal load 34,88 MWth.

Variasi real-time merupakan **engineering demo**, bukan klaim data aktual Berau. Product moisture dijaga di sekitar batas teknis umum wood pellet, tetapi spesifikasi kontrak final tetap harus dikonfigurasi dari dokumen resmi. Auxiliary ratio, reserve margin, equipment response, supplier movement, dan latency merupakan parameter simulasi yang harus diganti saat data lapangan tersedia.

## Struktur utama

- `src/hooks/useLiveSimulation.ts` — engine proses dan skenario real-time.
- `src/App.tsx` — shell aplikasi dan enam KPI Board.
- `src/components/LiveProcessStrip.tsx` — keterkaitan proses yang tersinkron.
- `src/components/` — panel coverage, operation, power, finance, supplier, equipment, decision queue, dan interaksi.
- `src/data/dashboard.ts` — navigasi, threshold, source coverage, dan module definitions.
- `src/styles.css` — design system industrial-premium-investor dan responsive layout.

## Integrasi data aktual berikutnya

UI disiapkan agar provider simulasi dapat diganti dengan:

- FastAPI;
- PostgreSQL/TimescaleDB;
- import Excel/CSV;
- MQTT, SCADA, PLC historian, atau API meter;
- role-based access, audit trail, maker-checker-approver, dan approval matrix.
