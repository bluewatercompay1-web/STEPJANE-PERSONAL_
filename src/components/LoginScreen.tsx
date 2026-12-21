import React from 'react';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { PARTNERS } from '../types';

interface LoginScreenProps {
  onSignIn: () => void;
  loading: boolean;
  error: string;
  unauthorizedEmail?: string | null;
  onSignOut?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSignIn,
  loading,
  error,
  unauthorizedEmail,
  onSignOut,
}) => {
  return (
    <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-4 sm:p-8 lg:p-12">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left: Editorial Photography Panel */}
        <div className="relative lg:col-span-5 min-h-[260px] lg:min-h-[600px] bg-gradient-to-br from-[#FFF1F2] via-[#F8FAFC] to-[#F0FDFA] overflow-hidden">
          <img
            src="/src/assets/images/login_editorial_boutique_1797878459843.jpg"
            alt="Espacio de ventas boutique con sobres rosa y verde azulado y comprobantes ordenados"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
          <div className="relative lg:absolute lg:inset-x-0 lg:bottom-0 p-7 sm:p-9 text-white flex flex-col justify-end h-full">
            <p className="text-xs font-medium tracking-wide text-white/85 mb-2">
              Control privado de ventas
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-balance">
              Comprobantes, facturas y división 50/50 en un solo lugar.
            </h2>
          </div>
        </div>

        {/* Right: Clean Auth Panel */}
        <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-between gap-8">
          <div>
            <div className="font-display text-2xl font-semibold tracking-tight text-slate-900 mb-10">
              Caja Compartida
            </div>

            {unauthorizedEmail ? (
              <div className="space-y-6">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#BE123C] flex items-center justify-center">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
                    Acceso restringido
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-md">
                    Iniciaste sesión con{' '}
                    <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-900">
                      {unauthorizedEmail}
                    </span>
                    , pero este registro está protegido exclusivamente para las
                    dos socias autorizadas.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#111827] text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-4 h-4" />
                      Cambiar de cuenta
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-3">
                  <h1 className="font-display text-3xl sm:text-[2.5rem] font-semibold text-slate-900 leading-[1.12] tracking-tight text-balance">
                    Bienvenidas a su registro seguro de ventas.
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                    Guarden cada comprobante paso a paso, controlen pagos
                    pendientes, generen facturas claras y consulten la mitad
                    exacta de cada una sin errores.
                  </p>
                </div>

                <div className="pt-2 space-y-3">
                  <button
                    type="button"
                    onClick={onSignIn}
                    disabled={loading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    <svg
                      className="w-4 h-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#FFFFFF"
                        d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.43-1.46 4.19-5.51 4.19-3.32 0-6.02-2.75-6.02-6.13s2.7-6.13 6.02-6.13c1.89 0 3.15.81 3.87 1.5l2.64-2.55C17.02 3.11 14.8 2.1 12.17 2.1 6.72 2.1 2.3 6.52 2.3 11.97s4.42 9.87 9.87 9.87c5.7 0 9.48-4.01 9.48-9.65 0-.65-.07-1.15-.3-1.09z"
                      />
                    </svg>
                    {loading ? 'Verificando acceso...' : 'Entrar con Google'}
                  </button>

                  {error && (
                    <p
                      role="alert"
                      className="text-sm text-[#BE123C] font-medium pt-1"
                    >
                      {error}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Authorized Partners Footer */}
          <div className="pt-6 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
              <span>Acceso exclusivo habilitado solo para dos correos</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PARTNERS.map((partner) => (
                <div
                  key={partner.email}
                  className="flex flex-col py-2.5 border-b border-slate-200"
                >
                  <span
                    className="text-sm font-semibold"
                    style={{ color: partner.textColor }}
                  >
                    {partner.name}
                  </span>
                  <span className="font-mono text-xs text-slate-500 truncate mt-0.5">
                    {partner.email}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
