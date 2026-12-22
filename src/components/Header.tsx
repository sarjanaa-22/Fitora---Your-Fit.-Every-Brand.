import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, Moon, Settings, Sun, X } from 'lucide-react';
import { useFitora, type AppView } from '../context/FitoraContext.tsx';

function scrollToLandingSection(sectionId: string) {
  window.setTimeout(() => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 60);
}

export function Header() {
  const { route, navigate, user, profile, signOutUser, theme, toggleTheme } = useFitora();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [route.view]);

  const authNavItems: Array<{ label: string; view: AppView; matches: AppView[] }> = [
    { label: 'Dashboard', view: 'dashboard', matches: ['dashboard'] },
    {
      label: 'FIT DNA',
      view: 'fit-dna',
      matches: ['fit-dna', 'measurements', 'measurement-history'],
    },
    { label: 'Size Intelligence', view: 'size-finder', matches: ['size-finder'] },
    { label: 'Fit Prediction', view: 'recommendations', matches: ['recommendations'] },
    { label: 'AI Assistant', view: 'stylist', matches: ['stylist', 'saved-outfits'] },
    { label: 'Fit Memory', view: 'wardrobe', matches: ['wardrobe'] },
  ];

  const handlePublicAnchor = (sectionId: string) => {
    setMobileOpen(false);
    if (route.view !== 'landing') {
      navigate('landing');
    }
    scrollToLandingSection(sectionId);
  };

  const handleSignOut = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await signOutUser();
    navigate('landing');
  };

  const displayName =
    profile?.displayName ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Account';

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ${
        scrolled
          ? 'bg-[#FAF8F4]/95 dark:bg-[#141210]/95 backdrop-blur-md border-b border-[#E6DFD3] dark:border-[#2C251F] shadow-[0_8px_24px_-22px_rgba(28,25,23,0.4)]'
          : 'bg-[#FAF8F4]/90 dark:bg-[#141210]/90 backdrop-blur-sm border-b border-[#E6DFD3]/70 dark:border-[#2A241E]/70'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => navigate(user ? 'dashboard' : 'landing')}
          className="flex flex-col items-start text-left cursor-pointer group shrink-0 fitora-pressable"
        >
          <span className="font-serif text-[26px] font-medium tracking-[0.16em] leading-none text-[#1C1917] dark:text-[#FAF8F4] group-hover:text-[#78563C] dark:group-hover:text-[#C8A684] transition-colors">
            FITORA
          </span>
          <span className="text-[8.5px] uppercase tracking-[0.26em] text-[#78563C] dark:text-[#C8A684] mt-1">
            Your Fit. Every Brand.
          </span>
        </button>

        {/* Desktop Nav */}
        {!user ? (
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            <button
              type="button"
              data-active={route.view === 'landing'}
              onClick={() => navigate('landing')}
              className={`fitora-nav-link text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                route.view === 'landing'
                  ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                  : 'text-[#6B655E] dark:text-[#B8AEA2] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handlePublicAnchor('how-it-works')}
              className="fitora-nav-link text-[13px] font-medium whitespace-nowrap text-[#6B655E] dark:text-[#B8AEA2] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handlePublicAnchor('features')}
              className="fitora-nav-link text-[13px] font-medium whitespace-nowrap text-[#6B655E] dark:text-[#B8AEA2] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              data-active={route.view === 'about'}
              onClick={() => navigate('about')}
              className={`fitora-nav-link text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                route.view === 'about'
                  ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                  : 'text-[#6B655E] dark:text-[#B8AEA2] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
              }`}
            >
              About
            </button>

            <div className="flex items-center gap-3 pl-5 border-l border-[#E6DFD3] dark:border-[#332C25]">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle colour theme"
                className="p-2 rounded-lg text-[#6B655E] dark:text-[#B8AEA2] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer fitora-pressable"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => navigate('auth', undefined, 'signin')}
                className="px-3.5 py-2 text-[13px] font-medium text-[#1C1917] dark:text-[#FAF8F4] hover:text-[#78563C] dark:hover:text-[#C8A684] transition-colors cursor-pointer whitespace-nowrap"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => navigate('auth', undefined, 'signup')}
                className="px-4.5 py-2 text-[13px] font-medium bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] rounded-lg hover:bg-[#332E2A] dark:hover:bg-[#EAE2D6] cursor-pointer whitespace-nowrap fitora-pressable"
              >
                Sign Up
              </button>
            </div>
          </nav>
        ) : (
          <nav aria-label="Workspace navigation" className="hidden lg:flex items-center gap-7">
            {authNavItems.map((item) => {
              const active = item.matches.includes(route.view);
              return (
                <button
                  key={item.view}
                  type="button"
                  data-active={active}
                  onClick={() => navigate(item.view)}
                  className={`fitora-nav-link text-[13px] font-medium whitespace-nowrap py-1 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#1C1917] dark:text-[#FAF8F4]'
                      : 'text-[#6B655E] dark:text-[#B8AEA2] hover:text-[#1C1917] dark:hover:text-[#FAF8F4]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <div className="flex items-center gap-2.5 pl-4 border-l border-[#E6DFD3] dark:border-[#332C25]">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle colour theme"
                className="p-2 rounded-lg text-[#6B655E] dark:text-[#B8AEA2] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] hover:text-[#1C1917] dark:hover:text-[#FAF8F4] transition-colors cursor-pointer fitora-pressable"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  aria-expanded={accountOpen}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer fitora-pressable ${
                    route.view === 'settings' || accountOpen
                      ? 'border-[#78563C] dark:border-[#C8A684] bg-[#F2EDE4] dark:bg-[#241F1A] text-[#1C1917] dark:text-[#FAF8F4]'
                      : 'border-[#E6DFD3] dark:border-[#332C25] text-[#1C1917] dark:text-[#FAF8F4] hover:border-[#D5C8B6] hover:bg-[#F2EDE4]/70 dark:hover:bg-[#241F1A]'
                  }`}
                >
                  <span className="max-w-[116px] truncate">{displayName}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      accountOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {accountOpen && (
                  <div className="fitora-dropdown-in absolute right-0 mt-2 w-52 bg-white dark:bg-[#1C1815] border border-[#E6DFD3] dark:border-[#332C25] rounded-xl shadow-[0_18px_40px_-16px_rgba(28,25,23,0.22)] py-1.5 z-50">
                    <div className="px-3.5 py-2 border-b border-[#F2EDE4] dark:border-[#2A241E]">
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#FAF8F4] truncate">
                        {displayName}
                      </p>
                      <p className="text-[11px] text-[#6B655E] dark:text-[#A3988C] truncate">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('settings');
                      }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-left text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#FAF8F4] dark:hover:bg-[#26201B] transition-colors cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#78563C] dark:text-[#C8A684]" />
                      Account Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-left text-[#7A2E1E] dark:text-[#E5A799] hover:bg-[#FCF3F1] dark:hover:bg-[#291B18] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Log Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </nav>
        )}

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle colour theme"
            className={`p-2 rounded-lg text-[#6B655E] dark:text-[#B8AEA2] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer ${
              !user ? 'md:hidden' : ''
            }`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className={`p-2 rounded-lg border border-[#E6DFD3] dark:border-[#332C25] text-[#1C1917] dark:text-[#FAF8F4] transition-colors cursor-pointer fitora-pressable ${
              !user ? 'md:hidden' : ''
            }`}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fitora-drawer-in lg:hidden border-t border-[#E6DFD3] dark:border-[#2A241E] bg-[#FAF8F4] dark:bg-[#141210] px-4 py-4 space-y-1 shadow-[0_18px_36px_-22px_rgba(28,25,23,0.3)]">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('landing');
                }}
                className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => handlePublicAnchor('how-it-works')}
                className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => handlePublicAnchor('features')}
                className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate('about');
                }}
                className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer"
              >
                About
              </button>
              <div className="pt-3 mt-2 border-t border-[#E6DFD3] dark:border-[#2A241E] flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('auth', undefined, 'signin');
                  }}
                  className="flex-1 py-2.5 text-xs font-medium border border-[#D8CBB8] dark:border-[#4A4036] rounded-lg text-[#1C1917] dark:text-[#FAF8F4] cursor-pointer fitora-pressable"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('auth', undefined, 'signup');
                  }}
                  className="flex-1 py-2.5 text-xs font-medium bg-[#1C1917] dark:bg-[#FAF8F4] text-[#FAF8F4] dark:text-[#1C1917] rounded-lg cursor-pointer fitora-pressable"
                >
                  Sign Up
                </button>
              </div>
            </>
          ) : (
            <>
              {authNavItems.map((item) => {
                const active = item.matches.includes(route.view);
                return (
                  <button
                    key={item.view}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate(item.view);
                    }}
                    className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F2EDE4] dark:bg-[#241F1A] text-[#1C1917] dark:text-[#FAF8F4]'
                        : 'text-[#6B655E] dark:text-[#B8AEA2] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <div className="pt-2 mt-2 border-t border-[#E6DFD3] dark:border-[#2A241E] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('settings');
                  }}
                  className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#1C1917] dark:text-[#FAF8F4] hover:bg-[#F2EDE4] dark:hover:bg-[#241F1A] transition-colors cursor-pointer"
                >
                  Account Settings
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg text-[#7A2E1E] dark:text-[#E5A799] hover:bg-[#FCF3F1] dark:hover:bg-[#291B18] transition-colors cursor-pointer"
                >
                  Log Out
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </header>
  );
}
