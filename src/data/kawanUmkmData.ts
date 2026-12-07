import heroCoffeeCafeImg from '../assets/images/real_coffee_cafe.jpg';
import aboutBatikPortraitImg from '../assets/images/real_about_batik_portrait.jpg';
import aboutCoffeePortraitImg from '../assets/images/real_about_coffee_portrait.jpg';
import catalogEspressoImg from '../assets/images/real_catalog_espresso.jpg';
import catalogSewingImg from '../assets/images/real_catalog_sewing.jpg';
import batikWorkshopImg from '../assets/images/real_batik_workshop.jpg';
import bambooTasikmalayaImg from '../assets/images/real_bamboo_tasikmalaya.jpg';

export const ASSETS = {
  heroWorkshop: heroCoffeeCafeImg,
  aboutBatik: aboutBatikPortraitImg,
  aboutEspresso: aboutCoffeePortraitImg,
  catalogEspresso: catalogEspressoImg,
  catalogSewing: catalogSewingImg,
  batikWorkshop: batikWorkshopImg,
  communityBamboo: bambooTasikmalayaImg,
};

export interface CampaignItem {
  id: 'kopi_dusun' | 'batik_sejahtera';
  title: string;
  umkmName: string;
  description: string;
  schemeLabel: string;
  targetAmount: number;
  collectedAmount: number;
  supporterCount: number;
  image: string;
  imageAlt: string;
}

export const INITIAL_CAMPAIGNS: CampaignItem[] = [
  {
    id: 'kopi_dusun',
    title: 'Mesin Espresso Komersial 2 Group',
    umkmName: 'Kedai Kopi Dusun',
    description:
      'Meningkatkan kapasitas produksi dari 50 cangkir menjadi 200 cangkir/hari.',
    schemeLabel: 'Donasi (Hibah) / Investasi Mikro (Bagi Hasil 5%/bulan)',
    targetAmount: 12000000,
    collectedAmount: 8500000,
    supporterCount: 34,
    image: catalogEspressoImg,
    imageAlt: 'Mesin espresso komersial stainless steel untuk Kedai Kopi Dusun',
  },
  {
    id: 'batik_sejahtera',
    title: 'Mesin Jahit High Speed & Obras Industri',
    umkmName: 'Konveksi Batik Tulis Sejahtera',
    description:
      'Mempercepat penyelesaian pesanan seragam dan pakaian batik.',
    schemeLabel: 'Donasi (Hibah) / Investasi Mikro (Bagi Hasil 4%/bulan)',
    targetAmount: 7500000,
    collectedAmount: 3000000,
    supporterCount: 19,
    image: catalogSewingImg,
    imageAlt: 'Mesin jahit high speed industri di bengkel konveksi',
  },
];

export interface TransparencyRecord {
  id: string;
  umkmName: string;
  equipment: string;
  status: string;
  receiptLabel: string;
  invoiceNumber: string;
  procurementDate: string;
  vendorName: string;
  totalValue: string;
  notes: string;
  image: string;
}

export const TRANSPARENCY_RECORDS: TransparencyRecord[] = [
  {
    id: 'bambu-jaya',
    umkmName: 'Kerajinan Bambu Jaya',
    equipment: 'Mesin Pemotong Bambu Otomatis',
    status: 'Selesai Dibeli & Diterima',
    receiptLabel: 'Lihat Invois & Foto Alat',
    invoiceNumber: 'INV/KWN/2026/0914',
    procurementDate: '18 September 2026',
    vendorName: 'CV Teknik Karya Nusantara',
    totalValue: 'Rp6.850.000',
    notes:
      'Unit telah diserahterimakan langsung ke bengkel Kerajinan Bambu Jaya disertai berita acara pemasangan dan pelatihan operator.',
    image: bambooTasikmalayaImg,
  },
  {
    id: 'kerupuk-barokah',
    umkmName: 'Kerupuk Ikan Barokah',
    equipment: 'Kuali Besar & Mesin Press Plastik',
    status: 'Dalam Proses Pengiriman',
    receiptLabel: 'Lihat Bukti Resi & Transaksi',
    invoiceNumber: 'INV/KWN/2026/1003',
    procurementDate: '04 Oktober 2026',
    vendorName: 'UD Sentra Mesin Pangan',
    totalValue: 'Rp4.200.000',
    notes:
      'Pembayaran lunas ke supplier resmi. Paket sedang dalam transit ekspedisi kargo menuju lokasi produksi UMKM.',
    image: heroCoffeeCafeImg,
  },
];

export interface ImpactReport {
  id: string;
  umkmName: string;
  title: string;
  updatedPeriod: string;
  progress: string;
  investorStatus?: string;
  metricHighlight: string;
  image: string;
}

export const IMPACT_REPORTS: ImpactReport[] = [
  {
    id: 'impact-bambu',
    umkmName: 'Kerajinan Bambu Jaya',
    title: 'Laporan Dampak: Kerajinan Bambu Jaya',
    updatedPeriod: 'Oktober 2026',
    progress:
      'Setelah mendapatkan Mesin Pemotong Bambu Otomatis, waktu produksi berkurang hingga 60%. Omzet bulanan meningkat sebesar 35% dan berhasil menambah 2 tenaga kerja lokal.',
    investorStatus:
      'Pembayaran imbal hasil bulan ke-3 telah ditransfer tepat waktu.',
    metricHighlight: '+35% Omzet Bulanan · -60% Waktu Produksi',
    image: bambooTasikmalayaImg,
  },
  {
    id: 'impact-kopi',
    umkmName: 'Kedai Kopi Dusun',
    title: 'Laporan Dampak: Kedai Kopi Dusun',
    updatedPeriod: 'September 2026',
    progress:
      'Alat pengering biji kopi berhasil dipasang. Kualitas hasil sangrai meningkat dan siap masuk ke pasar swalayan daerah.',
    metricHighlight: 'Siap Masuk Pasar Swalayan Daerah',
    image: batikWorkshopImg,
  },
];
