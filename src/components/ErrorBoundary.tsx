import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan tak terduga pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] px-6 text-[#2D3748]">
          <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm text-center">
            <h2 className="text-2xl font-bold mb-3 text-[#2D3748]">
              Terjadi Gangguan Koneksi Data
            </h2>
            <p className="text-sm text-[#718096] mb-6">
              Maaf, terjadi kendala saat memproses permintaan Anda. Silakan muat ulang halaman untuk mencoba lagi.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#E3822B] text-white font-semibold text-sm hover:bg-[#cf7220] transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
