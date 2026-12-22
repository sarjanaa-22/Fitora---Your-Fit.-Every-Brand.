import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useFitora } from '../context/FitoraContext.tsx';

export function Footer() {
  const { navigate, user, theme, toggleTheme } = useFitora();

  return (
    <footer className="border-t border-[#E6DFD3] dark:border-[#2A241E] bg-[#F2EDE4]/55 dark:bg-[#100E0C] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        <div className="md:col-span-5 space-y-4">
          <div>
            <p className="font-serif text-3xl font-medium tracking-[0.16em] text-[#1C1917] dark:text-[#FAF8F4]">
              FITORA
            </p>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#78563C] dark:text-[#C8A684] mt-1">
              Your Fit. Every Brand.
            </p>
          </div>
          <p className="text-[13px] text-[#6B655E] dark:text-[#A3988C] max-w-sm leading-relaxed">
            Personal fashion and fit intelligence built around five focused tools: FIT DNA,
            Universal Size Intelligence, Explainable Fit Prediction, AI Personal Fashion Assistant,
            and Fit Memory.
          </p>
        </div>

        <div className="md:col-span-4 space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917] dark:text-[#FAF8F4]">
            Core Platform
          </p>
          <ul className="space-y-2.5 text-[13px] text-[#6B655E] dark:text-[#B8AEA2]">
            {[
              {
                label: 'FIT DNA',
                action: () => navigate(user ? 'fit-dna' : 'auth', undefined, user ? undefined : 'signup'),
              },
              { label: 'Universal Size Intelligence', action: () => navigate('size-finder') },
              { label: 'Fit Prediction & Risk Alerts', action: () => navigate('recommendations') },
              { label: 'AI Personal Fashion Assistant', action: () => navigate('stylist') },
              { label: 'Fit Memory', action: () => navigate('wardrobe') },
            ].map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={item.action}
                  className="fitora-nav-link hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1C1917] dark:text-[#FAF8F4]">
            Information
          </p>
          <ul className="space-y-2.5 text-[13px] text-[#6B655E] dark:text-[#B8AEA2]">
            {[
              { label: 'About FITORA', view: 'about' as const },
              { label: 'Privacy Policy', view: 'privacy' as const },
              { label: 'Terms of Service', view: 'terms' as const },
              { label: 'Contact', view: 'contact' as const },
            ].map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={() => navigate(item.view)}
                  className="fitora-nav-link hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-[#E6DFD3] dark:border-[#2A241E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#6B655E] dark:text-[#A3988C]">
          <span>
            © {new Date().getFullYear()} FITORA. Private sizing guidance only—no invented brand charts or guaranteed fit on incomplete inputs.
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D8CBB8] dark:border-[#3A322A] rounded-lg text-xs text-[#1C1917] dark:text-[#FAF8F4] hover:border-[#78563C] dark:hover:border-[#C8A684] transition-colors cursor-pointer fitora-pressable"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
