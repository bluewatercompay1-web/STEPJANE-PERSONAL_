import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  Clock,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt as ReceiptIcon,
  X,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InvoiceModal } from './components/InvoiceModal';
import { LoginScreen } from './components/LoginScreen';
import { PendingPaymentsView } from './components/PendingPaymentsView';
import { ProductsView } from './components/ProductsView';
import { ReceiptsListView } from './components/ReceiptsListView';
import { ReceiptWizard } from './components/ReceiptWizard';
import {
  auth,
  googleProvider,
  isAuthorizedEmail,
  isQuotaExceededError,
  testConnection,
} from './lib/firebase';
import {
  subscribePendingPayments,
  subscribeProducts,
  subscribeReceipts,
} from './lib/firestoreService';
import {
  AppView,
  PartnerEmail,
  PARTNERS,
  PendingPayment,
  Product,
  Receipt,
} from './types';

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [dataError, setDataError] = useState('');
  const [dataLoading, setDataLoading] = useState(true);

  const [invoiceTarget, setInvoiceTarget] = useState<{
    receipt: Receipt;
    inlineImage?: string | null;
  } | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const authorizedEmail: PartnerEmail | null =
    user && user.emailVerified && isAuthorizedEmail(user.email)
      ? (user.email.toLowerCase() as PartnerEmail)
      : null;

  const currentPartner = PARTNERS.find((p) => p.email === authorizedEmail) ?? null;

  // Live Firestore subscriptions ONLY after auth readiness & verified allowlist
  useEffect(() => {
    if (!authReady || !authorizedEmail) {
      setProducts([]);
      setReceipts([]);
      setPendingPayments([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setDataError('');
    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 3) setDataLoading(false);
    };

    const handleErr = (err: Error) => {
      setDataLoading(false);
      if (isQuotaExceededError(err)) {
        setDataError(
          'Se alcanzó el límite diario gratuito de Firebase Firestore. El cupo se restablece automáticamente mañana.'
        );
      } else {
        setDataError(
          'No se pudo sincronizar la base de datos. Recarga la página o verifica tu conexión.'
        );
      }
    };

    const unsubProducts = subscribeProducts((rows) => {
      setProducts(rows);
      markLoaded();
    }, handleErr);

    const unsubReceipts = subscribeReceipts((rows) => {
      setReceipts(rows);
      markLoaded();
    }, handleErr);

    const unsubPending = subscribePendingPayments((rows) => {
      setPendingPayments(rows);
      markLoaded();
    }, handleErr);

    return () => {
      unsubProducts();
      unsubReceipts();
      unsubPending();
    };
  }, [authReady, authorizedEmail]);

  const handleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Cerraste la ventana antes de elegir tu correo.');
      } else {
        setAuthError('No se pudo iniciar sesión con Google. Intenta de nuevo.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('dashboard');
    setInvoiceTarget(null);
  };

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-slate-900">
            Caja Compartida
          </p>
          <p className="text-sm text-slate-500">Verificando sesión segura...</p>
        </div>
      </div>
    );
  }

  if (!user || !authorizedEmail || !currentPartner) {
    return (
      <LoginScreen
        onSignIn={handleSignIn}
        loading={authLoading}
        error={authError}
        unauthorizedEmail={user ? user.email || 'Correo sin verificar' : null}
        onSignOut={user ? handleSignOut : undefined}
      />
    );
  }

  const openPendingCount = pendingPayments.filter((p) => p.status === 'pending').length;

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'new-receipt', label: 'Nuevo comprobante', icon: FilePlus2 },
    {
      id: 'receipts',
      label: 'Comprobantes',
      icon: ReceiptIcon,
      count: receipts.length,
    },
    {
      id: 'pending',
      label: 'Pagos pendientes',
      icon: Clock,
      count: openPendingCount,
    },
    {
      id: 'products',
      label: 'Productos',
      icon: Package,
      count: products.length,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 min-h-screen sticky top-0 h-screen justify-between p-6">
        <div className="space-y-8">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="font-display text-2xl font-semibold text-slate-900 tracking-tight cursor-pointer text-left"
            >
              Caja Compartida
            </button>
            <p className="text-xs text-slate-500">Stephany &amp; Janeth</p>
          </div>

          <nav className="space-y-1" aria-label="Navegación principal">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-3 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-white/75' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account Footer */}
        <div className="pt-5 border-t border-slate-100 space-y-3">
          <div className="min-w-0">
            <p
              className="text-sm font-semibold truncate"
              style={{ color: currentPartner.textColor }}
            >
              {currentPartner.name}
            </p>
            <p className="font-mono text-[11px] text-slate-500 truncate mt-0.5">
              {currentPartner.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="font-display text-lg font-semibold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Caja Compartida
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Abrir menú"
          className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print lg:hidden fixed inset-x-0 top-14 bottom-0 z-40 bg-slate-950/30" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="bg-white border-b border-slate-200 p-4 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-xs tabular-nums opacity-75">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  className="text-xs font-semibold truncate"
                  style={{ color: currentPartner.textColor }}
                >
                  {currentPartner.name}
                </p>
                <p className="font-mono text-[11px] text-slate-500 truncate">
                  {currentPartner.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="no-print flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
        {dataError && (
          <div
            role="alert"
            className="mb-6 bg-[#FFF1F2] border border-[#FECDD3] text-[#9F1239] rounded-2xl px-5 py-3.5 text-sm font-medium"
          >
            {dataError}
          </div>
        )}

        {dataLoading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-10 w-64 bg-slate-200 rounded-xl" />
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 bg-white border border-slate-200 rounded-3xl" />
              ))}
            </div>
            <div className="h-64 bg-white border border-slate-200 rounded-3xl" />
          </div>
        ) : (
          <>
            {view === 'dashboard' && (
              <DashboardView
                partnerName={currentPartner.name}
                receipts={receipts}
                pendingPayments={pendingPayments}
                productCount={products.length}
                onNewReceipt={() => navigate('new-receipt')}
                onGoPending={() => navigate('pending')}
                onGoReceipts={() => navigate('receipts')}
                onGoProducts={() => navigate('products')}
                onOpenInvoice={(receipt) => setInvoiceTarget({ receipt })}
              />
            )}

            {view === 'new-receipt' && (
              <ReceiptWizard
                products={products}
                defaultEmail={authorizedEmail}
                onCancel={() => navigate('dashboard')}
                onSaved={(savedReceipt, previewImage) => {
                  setInvoiceTarget({ receipt: savedReceipt, inlineImage: previewImage });
                  navigate('receipts');
                }}
              />
            )}

            {view === 'receipts' && (
              <ReceiptsListView
                receipts={receipts}
                onNewReceipt={() => navigate('new-receipt')}
                onOpenInvoice={(receipt) => setInvoiceTarget({ receipt })}
              />
            )}

            {view === 'pending' && (
              <PendingPaymentsView
                products={products}
                pendingPayments={pendingPayments}
                defaultEmail={authorizedEmail}
                onTransferred={(receipt, previewImage) => {
                  setInvoiceTarget({ receipt, inlineImage: previewImage });
                  navigate('receipts');
                }}
              />
            )}

            {view === 'products' && <ProductsView products={products} />}
          </>
        )}
      </main>

      {/* Invoice Modal */}
      {invoiceTarget && (
        <InvoiceModal
          receipt={invoiceTarget.receipt}
          inlinePreviewImage={invoiceTarget.inlineImage}
          onClose={() => setInvoiceTarget(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
