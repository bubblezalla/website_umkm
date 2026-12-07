import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Phone,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  ASSETS,
  CampaignItem,
  IMPACT_REPORTS,
  INITIAL_CAMPAIGNS,
  TRANSPARENCY_RECORDS,
  TransparencyRecord,
} from './data/kawanUmkmData';
import {
  ApplicationRecord,
  fetchPublicCampaigns,
  fetchUserRecords,
  MembershipRecord,
  recordSupportPledge,
  saveCommunityMembership,
  submitEquipmentApplication,
  SupportRecord,
} from './services/firestoreService';

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function SafeImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FFF199]/60 via-[#FAFAFC] to-[#A2DAEE]/50 text-[#2D3748] p-6 text-center ${className ?? ''}`}
      >
        <ShieldCheck className="w-8 h-8 text-[#E3822B] mb-2" />
        <span className="font-display font-semibold text-sm">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

function KawanBrandLogo() {
  return (
    <a
      href="#beranda"
      className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-[#E3822B] rounded-md"
    >
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <rect width="32" height="32" rx="9" fill="#E3822B" />
        <path
          d="M9.5 10V22M9.5 16L16.5 10M12.8 13.3L18.2 22"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.5" cy="12" r="3" fill="#F4C553" />
      </svg>
      <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#2D3748]">
        Kawan <span className="text-[#C86914]">UMKM</span>
      </span>
    </a>
  );
}

interface ToastMessage {
  type: 'success' | 'error' | 'info';
  title: string;
  body: string;
}

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#tentang', label: 'Tentang Kami' },
  { href: '#katalog-alat', label: 'Katalog Alat' },
  { href: '#pengajuan', label: 'Pengajuan' },
  { href: '#transparansi', label: 'Transparansi' },
  { href: '#laporan-dampak', label: 'Dampak' },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [campaigns, setCampaigns] = useState<CampaignItem[]>(INITIAL_CAMPAIGNS);
  const [userSupports, setUserSupports] = useState<SupportRecord[]>([]);
  const [userApps, setUserApps] = useState<ApplicationRecord[]>([]);
  const [userMembership, setUserMembership] = useState<MembershipRecord | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<TransparencyRecord | null>(null);

  const [catalogSchemes, setCatalogSchemes] = useState<Record<string, 'donasi' | 'investasi'>>({
    kopi_dusun: 'donasi',
    batik_sejahtera: 'donasi',
  });
  const [catalogAmounts, setCatalogAmounts] = useState<Record<string, string>>({
    kopi_dusun: '',
    batik_sejahtera: '',
  });
  const [submittingCatalogId, setSubmittingCatalogId] = useState<string | null>(null);

  const [qrisUmkm, setQrisUmkm] = useState<'' | 'kopi_dusun' | 'batik_sejahtera' | 'umum'>('');
  const [qrisScheme, setQrisScheme] = useState<'donasi' | 'investasi'>('donasi');
  const [qrisAmount, setQrisAmount] = useState('');
  const [submittingQris, setSubmittingQris] = useState(false);

  const [ownerName, setOwnerName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [equipmentSpec, setEquipmentSpec] = useState('');
  const [fundingScheme, setFundingScheme] = useState<'donasi' | 'investasi' | 'keduanya'>('donasi');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [reason, setReason] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<'umkm' | 'donatur'>('umkm');
  const [submittingMember, setSubmittingMember] = useState(false);

  const catalogScrollRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: ToastMessage) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    fetchPublicCampaigns()
      .then((data) => setCampaigns(data))
      .catch(() => {
        // Keep baseline INITIAL_CAMPAIGNS on initial load error
      });
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (currentUser) {
        if (!memberName && currentUser.displayName) {
          setMemberName(currentUser.displayName);
        }
        if (!memberEmail && currentUser.email) {
          setMemberEmail(currentUser.email);
        }
        fetchUserRecords(currentUser.uid)
          .then(({ supports, applications, membership }) => {
            setUserSupports(supports);
            setUserApps(applications);
            setUserMembership(membership);
          })
          .catch(() => {
            // Structured error already logged in handleFirestoreError
          });
      } else {
        setUserSupports([]);
        setUserApps([]);
        setUserMembership(null);
      }
    });
    return unsubscribe;
  }, []);

  const ensureSignedInUser = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Login dibatalkan. Silakan masuk dengan Google agar data dapat disimpan ke Firebase.'
          : 'Gagal masuk dengan Google. Izinkan pop-up browser dan coba lagi.';
      showToast({
        type: 'info',
        title: 'Autentikasi Diperlukan',
        body: message,
      });
      return null;
    }
  };

  const refreshAllData = async (uid: string) => {
    const [latestCampaigns, records] = await Promise.all([
      fetchPublicCampaigns(),
      fetchUserRecords(uid),
    ]);
    setCampaigns(latestCampaigns);
    setUserSupports(records.supports);
    setUserApps(records.applications);
    setUserMembership(records.membership);
  };

  const handleCatalogSubmit = async (e: React.FormEvent, campaign: CampaignItem) => {
    e.preventDefault();
    const parsedAmount = parseInt(catalogAmounts[campaign.id] || '', 10);
    if (!parsedAmount || parsedAmount < 10000) {
      showToast({
        type: 'error',
        title: 'Nominal Belum Sesuai',
        body: 'Mohon masukkan nominal dukungan minimal Rp10.000.',
      });
      return;
    }

    setSubmittingCatalogId(campaign.id);
    try {
      const activeUser = await ensureSignedInUser();
      if (!activeUser) return;

      const selectedScheme = catalogSchemes[campaign.id] ?? 'donasi';
      await recordSupportPledge({
        uid: activeUser.uid,
        donorDisplayName: activeUser.displayName || 'Kawan Donatur',
        campaignId: campaign.id,
        equipmentName: campaign.title,
        scheme: selectedScheme,
        method: 'katalog',
        amount: parsedAmount,
      });

      await refreshAllData(activeUser.uid);
      setCatalogAmounts((prev) => ({ ...prev, [campaign.id]: '' }));

      const schemeLabel =
        selectedScheme === 'donasi'
          ? 'Donasi (Hibah)'
          : 'Investasi Bagi Hasil (Revenue Sharing)';
      showToast({
        type: 'success',
        title: 'Dukungan Tersimpan di Firebase',
        body: `Terima kasih! Dukungan sebesar ${formatRupiah(parsedAmount)} untuk "${campaign.title}" (${schemeLabel}) berhasil dicatat.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Dukungan',
        body: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan ke Firebase.',
      });
    } finally {
      setSubmittingCatalogId(null);
    }
  };

  const handleQrisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrisUmkm) {
      showToast({
        type: 'error',
        title: 'Pilih UMKM Penerima',
        body: 'Silakan pilih UMKM atau alat yang ingin didukung terlebih dahulu.',
      });
      return;
    }

    const parsedAmount = parseInt(qrisAmount, 10);
    if (!parsedAmount || parsedAmount < 10000) {
      showToast({
        type: 'error',
        title: 'Nominal Minimal Rp10.000',
        body: 'Nominal pembayaran QRIS minimal adalah Rp10.000.',
      });
      return;
    }

    const targetMap: Record<'kopi_dusun' | 'batik_sejahtera' | 'umum', string> = {
      kopi_dusun: 'Kedai Kopi Dusun (Mesin Espresso)',
      batik_sejahtera: 'Konveksi Batik Tulis Sejahtera (Mesin Jahit)',
      umum: 'Donasi Umum / Kas Platform KawanUMKM',
    };

    setSubmittingQris(true);
    try {
      const activeUser = await ensureSignedInUser();
      if (!activeUser) return;

      await recordSupportPledge({
        uid: activeUser.uid,
        donorDisplayName: activeUser.displayName || 'Kawan Donatur',
        campaignId: qrisUmkm,
        equipmentName: targetMap[qrisUmkm],
        scheme: qrisScheme,
        method: 'qris',
        amount: parsedAmount,
      });

      await refreshAllData(activeUser.uid);
      setQrisUmkm('');
      setQrisAmount('');
      showToast({
        type: 'success',
        title: 'Konfirmasi QRIS Tersimpan',
        body: `Konfirmasi pembayaran sebesar ${formatRupiah(parsedAmount)} untuk ${targetMap[qrisUmkm]} telah tercatat di Firebase.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Mencatat Pembayaran',
        body: err instanceof Error ? err.message : 'Silakan periksa koneksi Anda dan coba kembali.',
      });
    } finally {
      setSubmittingQris(false);
    }
  };

  const handleApplicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim() || !businessName.trim() || !equipmentSpec.trim()) {
      showToast({
        type: 'error',
        title: 'Data Belum Lengkap',
        body: 'Harap lengkapi nama pemilik, nama usaha, dan spesifikasi alat yang dibutuhkan.',
      });
      return;
    }

    const parsedCost = parseInt(estimatedCost, 10);
    if (!parsedCost || parsedCost < 100000) {
      showToast({
        type: 'error',
        title: 'Estimasi Biaya Minimal Rp100.000',
        body: 'Masukkan estimasi biaya alat minimal Rp100.000.',
      });
      return;
    }

    setSubmittingApp(true);
    try {
      const activeUser = await ensureSignedInUser();
      if (!activeUser) return;

      await submitEquipmentApplication({
        uid: activeUser.uid,
        ownerName,
        businessName,
        equipmentSpec,
        fundingScheme,
        estimatedCost: parsedCost,
        whatsapp,
        reason,
      });

      await refreshAllData(activeUser.uid);
      const submittedBiz = businessName;
      const submittedOwner = ownerName;
      const submittedTool = equipmentSpec;

      setOwnerName('');
      setBusinessName('');
      setEquipmentSpec('');
      setEstimatedCost('');
      setWhatsapp('');
      setReason('');

      showToast({
        type: 'success',
        title: 'Pengajuan Alat Tersimpan',
        body: `Terima kasih Bapak/Ibu ${submittedOwner} (${submittedBiz}). Pengajuan alat "${submittedTool}" masuk ke tahap verifikasi tim KawanUMKM.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Pengajuan Gagal Disimpan',
        body: err instanceof Error ? err.message : 'Periksa format WhatsApp dan lengkapi kolom wajib.',
      });
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleMembershipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberEmail.trim()) {
      showToast({
        type: 'error',
        title: 'Data Pendaftaran Kosong',
        body: 'Mohon isi nama lengkap dan alamat email aktif Anda.',
      });
      return;
    }

    setSubmittingMember(true);
    try {
      const activeUser = await ensureSignedInUser();
      if (!activeUser) return;

      await saveCommunityMembership({
        uid: activeUser.uid,
        fullName: memberName,
        email: memberEmail,
        role: memberRole,
      });

      await refreshAllData(activeUser.uid);
      const roleLabel = memberRole === 'umkm' ? 'Pelaku UMKM' : 'Donatur / Investor';
      showToast({
        type: 'success',
        title: 'Pendaftaran Komunitas Tersimpan',
        body: `Selamat datang ${memberName}! Anda terdaftar sebagai ${roleLabel} di Firebase KawanUMKM.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Pendaftaran Gagal',
        body: err instanceof Error ? err.message : 'Terjadi kendala saat menyimpan profil komunitas.',
      });
    } finally {
      setSubmittingMember(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast({
      type: 'info',
      title: 'Keluar dari Akun',
      body: 'Anda telah keluar dari sesi KawanUMKM.',
    });
  };

  const scrollCatalog = (direction: 'left' | 'right') => {
    if (!catalogScrollRef.current) return;
    const offset = direction === 'left' ? -360 : 360;
    catalogScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFC] text-[#2D3748]">
      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:max-w-md bg-white border border-[#E2E8F0] rounded-xl shadow-xl p-4 flex items-start gap-3"
        >
          <CheckCircle2
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              toast.type === 'error' ? 'text-red-600' : 'text-[#E3822B]'
            }`}
          />
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-sm text-[#2D3748]">{toast.title}</p>
            <p className="text-xs text-[#4A5568] mt-0.5 leading-relaxed">{toast.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="text-[#4A5568] hover:text-[#2D3748] p-1.5 cursor-pointer min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Navigation Bar — Compact Mobile & Desktop 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#FAFAFC]/95 backdrop-blur-sm border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <KawanBrandLogo />

          <nav
            aria-label="Navigasi utama"
            className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#2D3748]"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#C86914] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {!authReady ? (
              <span className="text-xs text-[#4A5568] whitespace-nowrap">Memuat...</span>
            ) : user ? (
              <button
                type="button"
                onClick={handleSignOut}
                title={`Masuk sebagai ${user.email ?? user.displayName}. Klik untuk keluar.`}
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#2D3748] hover:border-[#E3822B] hover:text-[#C86914] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{(user.displayName || 'Akun').split(' ')[0]}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void ensureSignedInUser()}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 min-h-[40px] rounded-lg bg-[#E3822B] text-white text-xs font-semibold hover:bg-[#cf7220] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white text-[#2D3748] hover:border-[#E3822B] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi seluler"
            className="lg:hidden border-t border-[#E2E8F0] bg-white px-4 py-3 space-y-1 shadow-md"
          >
            {[
              ...NAV_LINKS,
              { href: '#pembayaran-qris', label: 'Pembayaran QRIS' },
              { href: '#daftar', label: 'Daftar Komunitas' },
              { href: '#kontak', label: 'Kontak' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-semibold text-[#2D3748] hover:bg-[#FFF199]/40 hover:text-[#C86914] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION — High-Contrast Mobile Stack + Desktop Editorial Cutout Frame */}
        <section id="beranda" className="pt-4 pb-10 sm:pt-7 sm:pb-14">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="hero-notch-wrap">
              {/* Headline Notch */}
              <div className="hero-notch-box lg:inline-block lg:pr-8 lg:pb-5 lg:rounded-br-[28px] mb-4 lg:mb-0">
                <h1 className="font-display font-extrabold text-[1.75rem] sm:text-[2.5rem] lg:text-[3.25rem] leading-[1.1] tracking-tight text-[#2D3748] max-w-xl [text-wrap:balance]">
                  Bantu UMKM Lokal{' '}
                  <span className="text-[#C86914]">Fasilitas Layak</span>
                </h1>
              </div>

              {/* Hero Card: Clean top-image + bottom-panel on Mobile, Full-bleed Scrim Overlay on Desktop */}
              <div className="rounded-[24px] sm:rounded-[28px] overflow-hidden bg-[#1A202C] lg:-mt-20 border border-[#E2E8F0] md:border-none md:relative md:min-h-[470px] lg:min-h-[540px] flex flex-col justify-end">
                {/* Image Layer */}
                <div className="relative aspect-[16/10] md:aspect-auto md:absolute md:inset-0">
                  <SafeImage
                    src={ASSETS.heroWorkshop}
                    alt="Barista dan peralatan mesin kopi modern di usaha kedai kopi lokal"
                    fallbackTitle="Workshop Produksi UMKM Lokal"
                    className="w-full h-full object-cover object-center"
                  />
                  {/* Strong high-contrast dark scrim on md+ so overlaid copy is always sharp */}
                  <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-[#1A202C] via-[#1A202C]/75 to-[#1A202C]/20" />
                </div>

                {/* High-Contrast Content Layer (solid dark panel on mobile, high-contrast frosted dark panel on md+) */}
                <div className="relative z-10 p-5 sm:p-8 lg:p-10 flex flex-col md:flex-row md:items-end justify-between gap-5 bg-[#1A202C] md:bg-transparent">
                  <div className="max-w-xl md:bg-[#1A202C]/80 md:backdrop-blur-sm md:p-6 md:rounded-2xl md:border md:border-white/15">
                    <p className="text-white text-sm sm:text-base leading-relaxed mb-5">
                      Platform crowdfunding{' '}
                      <strong className="font-semibold text-[#FFF199]">kawanumkm.id</strong> yang
                      ditujukan untuk pelaku UMKM dengan keterbatasan modal dan alat usaha agar
                      mendapatkan fasilitas produksi yang lebih layak.
                    </p>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <a
                        href="#katalog-alat"
                        className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg bg-[#E3822B] text-white text-sm font-semibold hover:bg-[#cf7220] transition-colors whitespace-nowrap text-center"
                      >
                        Dukung UMKM Sekarang
                      </a>
                      <a
                        href="#pengajuan"
                        className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-lg border border-white/80 bg-[#1A202C]/50 text-white text-sm font-semibold hover:bg-white/20 transition-colors whitespace-nowrap text-center"
                      >
                        Ajukan Bantuan Alat
                      </a>
                    </div>
                  </div>

                  {/* Circular scroll-down button on tablet/desktop */}
                  <a
                    href="#tentang"
                    aria-label="Gulir ke Tentang Kami"
                    className="hidden md:inline-flex items-center justify-center w-12 h-12 rounded-full border border-white/80 bg-[#1A202C]/75 text-white hover:bg-[#E3822B] hover:border-[#E3822B] transition-colors shrink-0"
                  >
                    <ChevronDown className="w-5 h-5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MARQUEE TICKER BANNER */}
        <div className="border-y border-[#E2E8F0] bg-white py-3.5 sm:py-4 overflow-hidden select-none">
          <div className="marquee-track font-display font-bold text-sm sm:text-lg tracking-[0.14em] uppercase text-[#2D3748]">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8">
                <span>Kawan UMKM Indonesia</span>
                <span className="text-[#C86914]" aria-hidden="true">·</span>
                <span>Pengadaan Alat Produksi Lokal</span>
                <span className="text-[#E3822B]" aria-hidden="true">·</span>
                <span>Donasi Hibah & Investasi Mikro</span>
                <span className="text-[#C86914]" aria-hidden="true">·</span>
                <span>Transparansi Penyaluran Langsung</span>
                <span className="text-[#E3822B]" aria-hidden="true">·</span>
              </div>
            ))}
          </div>
        </div>

        {/* TENTANG KAMI — Responsive Order on Mobile, Flanking Portraits on Desktop */}
        <section id="tentang" className="bg-white py-14 sm:py-24 border-b border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-12 items-center gap-4 sm:gap-8">
              {/* Center text appears FIRST on mobile for immediate readability */}
              <div className="col-span-2 lg:col-span-6 order-1 lg:order-2 text-center px-1 sm:px-6 mb-4 lg:mb-0">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#C86914] mb-2.5">
                  Tentang KawanUMKM
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#2D3748] mb-4 [text-wrap:balance]">
                  Deskripsi Singkat Platform
                </h2>
                <p className="text-sm sm:text-lg text-[#4A5568] leading-relaxed max-w-xl mx-auto mb-7">
                  KawanUMKM adalah wadah crowdfunding yang menjembatani UMKM dengan para donatur dan
                  investor untuk pengadaan alat usaha spesifik demi meningkatkan kapasitas dan
                  perkembangan usaha lokal.
                </p>
                <a
                  href="#katalog-alat"
                  className="inline-flex items-center justify-center min-h-[44px] px-7 py-2.5 rounded-lg border-2 border-[#2D3748] text-[#2D3748] font-display font-bold text-sm tracking-wide hover:bg-[#E3822B] hover:border-[#E3822B] hover:text-white transition-colors whitespace-nowrap"
                >
                  Lihat Katalog Alat
                </a>
              </div>

              {/* Left portrait (side-by-side on mobile!) */}
              <div className="col-span-1 lg:col-span-3 order-2 lg:order-1">
                <div className="aspect-[3/4] max-w-[280px] mx-auto overflow-hidden rounded-tl-[16px] rounded-tr-[40px] sm:rounded-tr-[64px] rounded-br-[16px] rounded-bl-[16px] border border-[#E2E8F0]">
                  <SafeImage
                    src={ASSETS.aboutBatik}
                    alt="Pengrajin batik tulis lokal menggunakan canting di Trusmi Cirebon"
                    fallbackTitle="Pengrajin Batik Nusantara"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Right portrait (side-by-side on mobile!) */}
              <div className="col-span-1 lg:col-span-3 order-3">
                <div className="aspect-[3/4] max-w-[280px] mx-auto overflow-hidden rounded-tl-[40px] sm:rounded-tl-[64px] rounded-tr-[16px] rounded-br-[16px] rounded-bl-[16px] border border-[#E2E8F0]">
                  <SafeImage
                    src={ASSETS.aboutEspresso}
                    alt="Barista menyiapkan minuman kopi di kedai lokal"
                    fallbackTitle="Peralatan Produksi Kopi"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* KATALOG ALAT USAHA */}
        <section id="katalog-alat" className="bg-[#FAFAFC] py-14 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-10">
              <div className="max-w-2xl">
                <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#C86914] mb-2.5 [text-wrap:balance]">
                  01. Katalog Bantuan Alat Usaha & Galang Dana
                </h2>
                <p className="text-[#4A5568] text-sm sm:text-base">
                  Daftar kebutuhan alat produksi spesifik (equipment wishlist) dari pelaku UMKM yang
                  membutuhkan dukungan dana atau investasi:
                </p>
              </div>

              <div className="hidden lg:flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollCatalog('left')}
                  aria-label="Geser katalog ke kiri"
                  className="w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#2D3748] hover:border-[#E3822B] hover:text-[#C86914] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCatalog('right')}
                  aria-label="Geser katalog ke kanan"
                  className="w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white flex items-center justify-center text-[#2D3748] hover:border-[#E3822B] hover:text-[#C86914] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div
              ref={catalogScrollRef}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 items-stretch"
            >
              {campaigns.map((campaign) => {
                const progressPct = Math.min(
                  100,
                  Math.round((campaign.collectedAmount / campaign.targetAmount) * 100)
                );
                const isSubmitting = submittingCatalogId === campaign.id;

                return (
                  <article
                    key={campaign.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#FAFAFC]">
                      <SafeImage
                        src={campaign.image}
                        alt={campaign.imageAlt}
                        fallbackTitle={campaign.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="p-5 sm:p-6 flex-1 flex flex-col">
                      <p className="text-xs font-semibold text-[#4A5568] mb-1.5">
                        {campaign.umkmName} <span aria-hidden="true">·</span> {campaign.supporterCount}{' '}
                        Pendukung
                      </p>

                      <h3 className="font-display font-bold text-lg sm:text-xl text-[#2D3748] mb-2">
                        {campaign.title}
                      </h3>

                      <p className="text-sm text-[#4A5568] mb-3 leading-relaxed">
                        {campaign.description}
                      </p>

                      <p className="text-xs text-[#2D3748] mb-5">
                        <span className="font-semibold">Skema:</span> {campaign.schemeLabel}
                      </p>

                      <div className="mb-5">
                        <div className="flex flex-wrap items-baseline justify-between gap-1 text-xs mb-1.5 tabular-nums">
                          <span className="font-bold text-[#C86914]">
                            Terkumpul {formatRupiah(campaign.collectedAmount)}
                          </span>
                          <span className="text-[#4A5568]">
                            Target {formatRupiah(campaign.targetAmount)}
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#F4C553] to-[#E3822B] transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <form
                        onSubmit={(e) => void handleCatalogSubmit(e, campaign)}
                        className="mt-auto pt-4 border-t border-[#E2E8F0] space-y-3"
                      >
                        <div>
                          <label
                            htmlFor={`skema-${campaign.id}`}
                            className="block text-xs font-semibold text-[#2D3748] mb-1"
                          >
                            Pilih Skema Dukungan
                          </label>
                          <select
                            id={`skema-${campaign.id}`}
                            value={catalogSchemes[campaign.id] ?? 'donasi'}
                            onChange={(e) =>
                              setCatalogSchemes((prev) => ({
                                ...prev,
                                [campaign.id]: e.target.value as 'donasi' | 'investasi',
                              }))
                            }
                            className="w-full px-3 min-h-[44px] text-base sm:text-sm rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                          >
                            <option value="donasi">Donasi (Hibah)</option>
                            <option value="investasi">Investasi Bagi Hasil (Revenue Sharing)</option>
                          </select>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="number"
                            min={10000}
                            step={5000}
                            required
                            placeholder="Nominal Rp"
                            aria-label={`Nominal dukungan untuk ${campaign.title}`}
                            value={catalogAmounts[campaign.id] ?? ''}
                            onChange={(e) =>
                              setCatalogAmounts((prev) => ({
                                ...prev,
                                [campaign.id]: e.target.value,
                              }))
                            }
                            className="flex-1 min-w-0 px-3 min-h-[44px] text-base sm:text-sm rounded-lg border border-[#E2E8F0] bg-white text-[#2D3748] tabular-nums focus:outline-none focus:border-[#E3822B]"
                          />
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 min-h-[44px] rounded-lg bg-[#E3822B] text-white text-sm font-semibold hover:bg-[#cf7220] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isSubmitting ? 'Menyimpan...' : 'Dukung Alat Ini'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </article>
                );
              })}

              {/* 3rd Verified Completion Spotlight Card */}
              <article className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden flex flex-col md:col-span-2 lg:col-span-1">
                <div className="aspect-[4/3] overflow-hidden bg-[#FAFAFC]">
                  <SafeImage
                    src={ASSETS.communityBamboo}
                    alt="Pengrajin anyaman bambu di Tasikmalaya Jawa Barat"
                    fallbackTitle="Kerajinan Bambu Jaya"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 sm:p-6 flex-1 flex flex-col">
                  <p className="text-xs font-semibold text-[#4A5568] mb-1.5">
                    Kerajinan Bambu Jaya <span aria-hidden="true">·</span> Pengadaan Selesai
                  </p>
                  <h3 className="font-display font-bold text-lg sm:text-xl text-[#2D3748] mb-2">
                    Mesin Pemotong Bambu Otomatis
                  </h3>
                  <p className="text-sm text-[#4A5568] mb-4 leading-relaxed">
                    Alat telah diterima dan beroperasi penuh. Waktu produksi berkurang 60% dan omzet
                    bulanan meningkat 35% dengan tambahan 2 tenaga kerja lokal.
                  </p>

                  <div className="mb-5">
                    <div className="flex items-baseline justify-between text-xs mb-1.5 tabular-nums">
                      <span className="font-bold text-[#2D3748]">Terdanai 100%</span>
                      <span className="text-[#4A5568]">Rp6.850.000</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-[#F4C553]" />
                    </div>
                  </div>

                  <div className="mt-auto pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                    <a
                      href="#transparansi"
                      className="text-sm font-semibold text-[#C86914] hover:underline inline-flex items-center gap-1.5 min-h-[40px]"
                    >
                      <span>Lihat Bukti Pengadaan</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href="#laporan-dampak"
                      className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg border border-[#2D3748] text-xs font-semibold text-[#2D3748] hover:bg-[#2D3748] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Laporan Dampak
                    </a>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* PEMBAYARAN & DONASI VIA QRIS */}
        <section
          id="pembayaran-qris"
          className="py-14 sm:py-24 border-y border-[#E2E8F0]"
          style={{
            background:
              'linear-gradient(135deg, rgba(162, 218, 238, 0.25) 0%, rgba(255, 241, 153, 0.28) 100%)',
          }}
        >
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#2D3748] mb-2.5">
                Pembayaran & Donasi via QRIS
              </h2>
              <p className="text-sm sm:text-base text-[#4A5568]">
                Bantu UMKM lebih cepat, instan, dan bebas biaya admin dengan QRIS Standar Nasional.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-8 items-center">
              <form onSubmit={(e) => void handleQrisSubmit(e)} className="lg:col-span-7 space-y-5">
                <div>
                  <label htmlFor="pilih_umkm" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Pilih UMKM / Alat yang Didukung
                  </label>
                  <select
                    id="pilih_umkm"
                    required
                    value={qrisUmkm}
                    onChange={(e) =>
                      setQrisUmkm(e.target.value as '' | 'kopi_dusun' | 'batik_sejahtera' | 'umum')
                    }
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                  >
                    <option value="">-- Pilih UMKM Penerima --</option>
                    <option value="kopi_dusun">Kedai Kopi Dusun (Mesin Espresso)</option>
                    <option value="batik_sejahtera">Konveksi Batik Tulis Sejahtera (Mesin Jahit)</option>
                    <option value="umum">Donasi Umum / Kas Platform KawanUMKM</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="skema_qris" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Skema Dukungan
                  </label>
                  <select
                    id="skema_qris"
                    value={qrisScheme}
                    onChange={(e) => setQrisScheme(e.target.value as 'donasi' | 'investasi')}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                  >
                    <option value="donasi">Donasi (Hibah)</option>
                    <option value="investasi">Investasi Bagi Hasil (Revenue Sharing)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="nominal_qris" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Nominal Dukungan (Rp)
                  </label>
                  <input
                    id="nominal_qris"
                    type="number"
                    min={10000}
                    required
                    placeholder="Contoh: 50000"
                    value={qrisAmount}
                    onChange={(e) => setQrisAmount(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-white text-base sm:text-sm text-[#2D3748] tabular-nums focus:outline-none focus:border-[#E3822B]"
                  />
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 mt-2.5">
                    {[25000, 50000, 100000, 250000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQrisAmount(String(preset))}
                        className="px-3 min-h-[40px] rounded-md border border-[#E2E8F0] bg-[#FAFAFC] text-xs font-semibold text-[#2D3748] hover:border-[#E3822B] hover:text-[#C86914] transition-colors tabular-nums cursor-pointer"
                      >
                        {formatRupiah(preset)}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingQris}
                  className="w-full min-h-[46px] rounded-lg bg-[#E3822B] text-white font-semibold text-sm hover:bg-[#cf7220] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submittingQris ? 'Menyimpan Konfirmasi...' : 'Konfirmasi Telah Membayar'}
                </button>
              </form>

              <div className="lg:col-span-5 bg-[#FAFAFC] rounded-xl border-2 border-dashed border-[#A2DAEE] p-5 sm:p-6 text-center">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2D3748] mb-3">
                  <QrCode className="w-4 h-4 text-[#C86914]" />
                  <span>Scan Kode QRIS KawanUMKM</span>
                </div>
                <div className="w-44 h-44 mx-auto my-2 bg-white p-2 rounded-xl border border-[#E2E8F0] flex items-center justify-center">
                  <SafeImage
                    src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://kawanumkm.id/pay/qris-official"
                    alt="QRIS Resmi KawanUMKM"
                    fallbackTitle="QRIS KawanUMKM"
                    className="w-full h-full object-contain"
                  />
                </div>
                <p className="text-xs text-[#4A5568] mt-4 leading-relaxed">
                  <strong className="text-[#2D3748]">Mendukung:</strong> GoPay, OVO, DANA, ShopeePay,
                  LinkAja, BCA, Mandiri, BRI, BNI, dan e-Wallet / Mobile Banking lainnya.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TRANSPARANSI & PEMBELIAN ALAT LANGSUNG */}
        <section id="transparansi" className="bg-[#FAFAFC] py-14 sm:py-24">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#C86914] mb-2.5">
                03. Transparansi & Pembelian Alat Langsung
              </h2>
              <p className="text-sm sm:text-base text-[#4A5568]">
                Dana disalurkan secara langsung dalam bentuk pengadaan barang/alat produksi untuk
                menjaga akuntabilitas publik.
              </p>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="md:hidden space-y-4">
              {TRANSPARENCY_RECORDS.map((row) => (
                <div
                  key={row.id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display font-bold text-base text-[#2D3748]">
                      {row.umkmName}
                    </h3>
                    <span className="font-semibold text-sm text-[#2D3748] tabular-nums shrink-0">
                      {row.totalValue}
                    </span>
                  </div>
                  <p className="text-sm text-[#2D3748]">{row.equipment}</p>
                  <p className="text-xs text-[#4A5568]">Status: {row.status}</p>
                  <button
                    type="button"
                    onClick={() => setActiveReceipt(row)}
                    className="w-full mt-2 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#E3822B] text-[#C86914] font-semibold text-xs hover:bg-[#E3822B] hover:text-white transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{row.receiptLabel}</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F4C553] text-[#2D3748]">
                      <th className="py-4 px-5 font-display font-bold text-sm">Nama UMKM</th>
                      <th className="py-4 px-5 font-display font-bold text-sm">Alat Dibelikan</th>
                      <th className="py-4 px-5 font-display font-bold text-sm">Status Pengadaan</th>
                      <th className="py-4 px-5 font-display font-bold text-sm">Nilai Pengadaan</th>
                      <th className="py-4 px-5 font-display font-bold text-sm">Bukti Pembelian / Nota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {TRANSPARENCY_RECORDS.map((row) => (
                      <tr key={row.id} className="hover:bg-[#FAFAFC] transition-colors">
                        <td className="py-4 px-5 font-semibold text-[#2D3748]">{row.umkmName}</td>
                        <td className="py-4 px-5 text-[#2D3748]">{row.equipment}</td>
                        <td className="py-4 px-5 text-[#4A5568]">{row.status}</td>
                        <td className="py-4 px-5 font-medium text-[#2D3748] tabular-nums">
                          {row.totalValue}
                        </td>
                        <td className="py-4 px-5">
                          <button
                            type="button"
                            onClick={() => setActiveReceipt(row)}
                            className="inline-flex items-center gap-1.5 text-[#C86914] font-semibold hover:underline cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
                            <span>{row.receiptLabel}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* LAPORAN PERKEMBANGAN & DAMPAK */}
        <section id="laporan-dampak" className="bg-white py-14 sm:py-24 border-y border-[#E2E8F0]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
              <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#2D3748] mb-2.5">
                04. Laporan Perkembangan & Dampak
              </h2>
              <p className="text-sm sm:text-base text-[#4A5568]">
                Pembaharuan berkala mengenai penggunaan alat dan perkembangan usaha UMKM kepada
                donatur dan investor.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {IMPACT_REPORTS.map((report) => (
                <article
                  key={report.id}
                  className="rounded-2xl border border-[#E2E8F0] bg-[#FFF199]/45 overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/9] overflow-hidden bg-[#FAFAFC]">
                    <SafeImage
                      src={report.image}
                      alt={report.title}
                      fallbackTitle={report.umkmName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 sm:p-7 flex-1 flex flex-col">
                    <p className="text-xs font-semibold text-[#2D3748]/80 mb-2">
                      {report.updatedPeriod} <span aria-hidden="true">·</span> {report.metricHighlight}
                    </p>
                    <h3 className="font-display font-bold text-lg sm:text-xl text-[#2D3748] mb-3">
                      {report.title}
                    </h3>
                    <p className="text-sm text-[#2D3748] leading-relaxed mb-3">
                      <strong className="font-semibold">Perkembangan:</strong> {report.progress}
                    </p>
                    {report.investorStatus && (
                      <p className="text-sm text-[#2D3748] mt-auto pt-3 border-t border-[#2D3748]/15">
                        <strong className="font-semibold text-[#9C4C09]">
                          Status Bagi Hasil (Investor):
                        </strong>{' '}
                        {report.investorStatus}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* PENGAJUAN BANTUAN ALAT USAHA */}
        <section id="pengajuan" className="bg-[#FAFAFC] py-14 sm:py-24">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
              <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#2D3748] mb-2.5">
                Pengajuan Bantuan Alat Usaha (Untuk UMKM)
              </h2>
              <p className="text-sm sm:text-base text-[#4A5568]">
                Ajukan kebutuhan alat produksi spesifik usaha Anda melalui formulir di bawah ini. Data
                pengajuan tersimpan aman di Firebase untuk tahap verifikasi tim KawanUMKM.
              </p>
            </div>

            <form
              onSubmit={(e) => void handleApplicationSubmit(e)}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-10 space-y-5"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="nama_pemilik" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Nama Pemilik Usaha
                  </label>
                  <input
                    id="nama_pemilik"
                    type="text"
                    required
                    placeholder="Masukkan nama lengkap"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="nama_usaha" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Nama Usaha / Toko
                  </label>
                  <input
                    id="nama_usaha"
                    type="text"
                    required
                    placeholder="Masukkan nama usaha"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="alat_dibutuhkan" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Nama & Spesifikasi Alat Usaha (Equipment Wishlist)
                  </label>
                  <input
                    id="alat_dibutuhkan"
                    type="text"
                    required
                    placeholder="Contoh: Mesin Obras Industri Brand X"
                    value={equipmentSpec}
                    onChange={(e) => setEquipmentSpec(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="skema_diajukan" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Pilihan Skema Pendanaan
                  </label>
                  <select
                    id="skema_diajukan"
                    value={fundingScheme}
                    onChange={(e) =>
                      setFundingScheme(e.target.value as 'donasi' | 'investasi' | 'keduanya')
                    }
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  >
                    <option value="donasi">Donasi / Hibah</option>
                    <option value="investasi">Investasi Bagi Hasil (Revenue Sharing)</option>
                    <option value="keduanya">Terima Keduanya</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="estimasi_biaya" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Estimasi Biaya Alat (Rp)
                  </label>
                  <input
                    id="estimasi_biaya"
                    type="number"
                    min={100000}
                    required
                    placeholder="Masukkan total nominal"
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] tabular-nums focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="whatsapp" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                    Nomor WhatsApp / Kontak
                  </label>
                  <input
                    id="whatsapp"
                    type="tel"
                    required
                    placeholder="08xxxxxxxxxx"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-3.5 min-h-[44px] rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] tabular-nums focus:outline-none focus:border-[#E3822B] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="alasan" className="block text-sm font-semibold text-[#2D3748] mb-1.5">
                  Alasan & Dampak Penambahan Alat Terhadap Usaha
                </label>
                <textarea
                  id="alasan"
                  rows={4}
                  placeholder="Jelaskan bagaimana alat ini membantu meningkatkan produksi usaha Anda..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] bg-[#FAFAFC] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={submittingApp}
                className="w-full min-h-[46px] rounded-lg bg-[#E3822B] text-white font-semibold text-sm hover:bg-[#cf7220] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submittingApp ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Bantuan'}
              </button>
            </form>
          </div>
        </section>

        {/* DAFTAR & BERGABUNG — Split Image + Underlined Form */}
        <section id="daftar" className="bg-white py-14 sm:py-24 border-t border-[#E2E8F0]">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-14">
              <div className="lg:col-span-5">
                <div className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[320px] rounded-2xl overflow-hidden border border-[#E2E8F0]">
                  <SafeImage
                    src={ASSETS.batikWorkshop}
                    alt="Pengrajin batik tulis Indonesia sedang bekerja di bengkel produksi"
                    fallbackTitle="Komunitas KawanUMKM"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-center">
                <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#2D3748] mb-3">
                  Daftar & Bergabung dengan KawanUMKM
                </h2>
                <p className="text-sm sm:text-base text-[#4A5568] mb-7 leading-relaxed">
                  Isi formulir di bawah ini untuk menjadi bagian dari komunitas KawanUMKM, baik sebagai
                  pelaku UMKM yang membutuhkan dukungan maupun sebagai donatur/investor yang ingin
                  membantu.
                </p>

                <form onSubmit={(e) => void handleMembershipSubmit(e)} className="space-y-6">
                  <div>
                    <label htmlFor="nama" className="block text-xs font-semibold text-[#4A5568]">
                      Nama Lengkap
                    </label>
                    <input
                      id="nama"
                      type="text"
                      required
                      placeholder="Masukkan nama lengkap"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      className="w-full min-h-[44px] py-2 bg-transparent border-b border-[#CBD5E0] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-[#4A5568]">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      placeholder="Masukkan email aktif"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      className="w-full min-h-[44px] py-2 bg-transparent border-b border-[#CBD5E0] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                    />
                  </div>

                  <div>
                    <label htmlFor="peran" className="block text-xs font-semibold text-[#4A5568]">
                      Peran Anda
                    </label>
                    <select
                      id="peran"
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value as 'umkm' | 'donatur')}
                      className="w-full min-h-[44px] py-2 bg-transparent border-b border-[#CBD5E0] text-base sm:text-sm text-[#2D3748] focus:outline-none focus:border-[#E3822B]"
                    >
                      <option value="umkm">Pelaku UMKM</option>
                      <option value="donatur">Donatur / Investor</option>
                    </select>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submittingMember}
                      className="w-full sm:w-auto min-h-[46px] px-10 rounded-lg border-2 border-[#2D3748] text-[#2D3748] font-display font-bold text-sm tracking-wide hover:bg-[#E3822B] hover:border-[#E3822B] hover:text-white disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {submittingMember ? 'Menyimpan...' : 'Daftar Sekarang'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* RIWAYAT DATA TERSIMPAN DI FIREBASE */}
        <section className="bg-[#FAFAFC] py-12 sm:py-16 border-t border-[#E2E8F0]">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display font-bold text-xl sm:text-2xl text-[#2D3748]">
                  Riwayat Data Tersimpan (Firebase)
                </h2>
                <p className="text-sm text-[#4A5568]">
                  Pantau catatan donasi, pengajuan alat usaha, dan profil keanggotaan Anda yang
                  tersimpan di Cloud Firestore.
                </p>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => void ensureSignedInUser()}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] rounded-lg bg-[#E3822B] text-white text-xs font-semibold hover:bg-[#cf7220] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Masuk untuk Lihat Riwayat</span>
                </button>
              )}
            </div>

            {user ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                  <h3 className="font-display font-bold text-base text-[#2D3748] mb-3">
                    Dukungan & QRIS Saya ({userSupports.length})
                  </h3>
                  {userSupports.length === 0 ? (
                    <p className="text-xs text-[#4A5568]">
                      Belum ada riwayat dukungan tercatat untuk akun ini.
                    </p>
                  ) : (
                    <ul className="space-y-3 text-xs">
                      {userSupports.slice(0, 5).map((item) => (
                        <li
                          key={item.id}
                          className="pb-2.5 border-b border-[#E2E8F0] last:border-none last:pb-0"
                        >
                          <p className="font-semibold text-[#2D3748]">{item.equipmentName}</p>
                          <p className="text-[#4A5568] tabular-nums mt-0.5">
                            {formatRupiah(item.amount)} ·{' '}
                            {item.scheme === 'donasi' ? 'Donasi' : 'Investasi'} ·{' '}
                            {item.method.toUpperCase()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                  <h3 className="font-display font-bold text-base text-[#2D3748] mb-3">
                    Pengajuan Alat Saya ({userApps.length})
                  </h3>
                  {userApps.length === 0 ? (
                    <p className="text-xs text-[#4A5568]">
                      Belum ada pengajuan bantuan alat yang dikirim.
                    </p>
                  ) : (
                    <ul className="space-y-3 text-xs">
                      {userApps.slice(0, 5).map((app) => (
                        <li
                          key={app.id}
                          className="pb-2.5 border-b border-[#E2E8F0] last:border-none last:pb-0"
                        >
                          <p className="font-semibold text-[#2D3748]">
                            {app.businessName} — {app.equipmentSpec}
                          </p>
                          <p className="text-[#4A5568] tabular-nums mt-0.5">
                            Estimasi {formatRupiah(app.estimatedCost)} · Status: {app.status}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white rounded-xl border border-[#E2E8F0] p-5">
                  <h3 className="font-display font-bold text-base text-[#2D3748] mb-3">
                    Profil Komunitas
                  </h3>
                  {userMembership ? (
                    <div className="space-y-1.5 text-xs">
                      <p className="font-semibold text-[#2D3748]">{userMembership.fullName}</p>
                      <p className="text-[#4A5568]">{userMembership.email}</p>
                      <p className="text-[#C86914] font-semibold">
                        Peran:{' '}
                        {userMembership.role === 'umkm' ? 'Pelaku UMKM' : 'Donatur / Investor'}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#4A5568]">
                      Anda belum melengkapi formulir pendaftaran komunitas di atas.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 sm:p-6 text-sm text-[#4A5568]">
                Masuk dengan akun Google Anda saat mengirim formulir untuk menyimpan serta meninjau
                kembali seluruh catatan dukungan, pengajuan alat, dan keanggotaan secara permanen di
                Firebase.
              </div>
            )}
          </div>
        </section>

        {/* KONTAK */}
        <section id="kontak" className="bg-white py-12 sm:py-16 border-t border-[#E2E8F0]">
          <div className="max-w-[1100px] mx-auto px-4 sm:px-8 text-center">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#C86914] mb-6">
              Hubungi Kami
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 text-sm text-[#4A5568]">
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-[#FAFAFC] border border-[#E2E8F0]">
                <Mail className="w-5 h-5 text-[#C86914]" />
                <span className="font-semibold text-[#2D3748]">Email</span>
                <span className="break-all">43050250027@student.uinsalatiga.ac.id</span>
              </div>
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-[#FAFAFC] border border-[#E2E8F0]">
                <Phone className="w-5 h-5 text-[#C86914]" />
                <span className="font-semibold text-[#2D3748]">Telepon / WhatsApp</span>
                <span className="tabular-nums">+62 857-0072-0825</span>
              </div>
              <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-[#FAFAFC] border border-[#E2E8F0]">
                <MapPin className="w-5 h-5 text-[#C86914]" />
                <span className="font-semibold text-[#2D3748]">Alamat</span>
                <span>Jalan Siranda Raya no. 12 Salatiga, Indonesia</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-[#1A202C] text-white py-8 px-4 text-center text-xs sm:text-sm">
        <p className="text-white/90">
          &copy; 2026 KawanUMKM (kawanumkm.id). Dibuat untuk Mendukung Usaha Lokal Indonesia.
        </p>
      </footer>

      {/* Modal Bukti Transparansi Pengadaan */}
      {activeReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden border border-[#E2E8F0] shadow-xl">
            <div className="aspect-[16/9] overflow-hidden bg-[#FAFAFC] relative">
              <SafeImage
                src={activeReceipt.image}
                alt={activeReceipt.equipment}
                fallbackTitle={activeReceipt.equipment}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                aria-label="Tutup detail bukti"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#1A202C]/90 text-white flex items-center justify-center hover:bg-[#E3822B] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-3 text-sm">
              <p className="text-xs font-semibold text-[#4A5568]">
                {activeReceipt.invoiceNumber} · {activeReceipt.procurementDate}
              </p>
              <h3 id="receipt-modal-title" className="font-display font-bold text-lg sm:text-xl text-[#2D3748]">
                {activeReceipt.umkmName} — {activeReceipt.equipment}
              </h3>
              <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#E2E8F0] text-xs">
                <div>
                  <span className="text-[#4A5568] block">Vendor Pengadaan</span>
                  <span className="font-semibold text-[#2D3748]">{activeReceipt.vendorName}</span>
                </div>
                <div>
                  <span className="text-[#4A5568] block">Total Nilai Nota</span>
                  <span className="font-semibold text-[#C86914] tabular-nums">
                    {activeReceipt.totalValue}
                  </span>
                </div>
              </div>
              <p className="text-[#4A5568] leading-relaxed">{activeReceipt.notes}</p>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="w-full min-h-[44px] rounded-lg bg-[#2D3748] text-white font-semibold text-sm hover:bg-[#E3822B] transition-colors cursor-pointer"
              >
                Tutup Dokumen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
