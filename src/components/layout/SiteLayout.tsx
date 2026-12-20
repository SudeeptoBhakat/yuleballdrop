import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AppBackground } from './AppBackground';
import { Footer } from './Footer';
import { Navbar } from './Navbar';
import { Snowfall } from './Snowfall';

export function SiteLayout() {
  const location = useLocation();
  const isLanding = location.pathname === '/';

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const timer = window.setTimeout(() => {
        const target = document.getElementById(id);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash, location.key]);

  return (
    <div className="relative flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-gold-300 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-midnight-950"
      >
        Skip to content
      </a>
      <AppBackground />
      <Snowfall />
      <Navbar />
      <main id="main-content" className="relative z-10 flex-1">
        <Outlet />
      </main>
      <Footer variant={isLanding ? 'full' : 'slim'} />
    </div>
  );
}
