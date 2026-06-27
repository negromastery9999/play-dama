import { useEffect } from 'react';
import { useAppStore } from './store';
import Login from './components/Login';
import Layout from './components/Layout';

export default function App() {
  const { isAuthenticated, isLoadingAuth, effectiveTheme } = useAppStore();

  // Apply theme to body
  useEffect(() => {
    document.documentElement.style.backgroundColor = effectiveTheme === 'dark' ? '#262421' : '#f5f5f5';
    document.documentElement.style.colorScheme = effectiveTheme;
  }, [effectiveTheme]);

  // Listen for system theme changes when auto
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const settings = useAppStore.getState().settings;
      if (settings.theme === 'auto') {
        useAppStore.setState({
          effectiveTheme: mq.matches ? 'dark' : 'light',
        });
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (isLoadingAuth) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center"
        style={{ backgroundColor: '#262421' }}
      >
        <div className="text-2xl font-black mb-4" style={{ color: '#fff' }}>
          Dama<span style={{ color: '#81b64c' }}>.com</span>
        </div>
        <div className="w-8 h-8 border-3 border-green-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return <Layout />;
}
