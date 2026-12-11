import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminPage } from './components/AdminPage';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { MyBookingsPage } from './components/MyBookingsPage';
import { type ActiveTab, Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';

function AppShell() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {activeTab === 'events' && <DashboardPage onNotify={setToast} />}
        {activeTab === 'bookings' && <MyBookingsPage onNotify={setToast} />}
        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminPage onNotify={setToast} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
