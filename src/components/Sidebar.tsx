import React, { useEffect } from 'react';
import {
  Award,
  Bot,
  Compass,
  FlaskConical,
  LayoutDashboard,
  RotateCcw,
  ShieldCheck,
  Target,
  UserCheck,
  X,
} from 'lucide-react';
import type { NavTab, SkillTruthSummary } from '../types/career';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  truthSummary: SkillTruthSummary;
  isSampleMode: boolean;
  onLoadSample: () => void;
  onResetBlank: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Journey Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Student Profile', icon: UserCheck },
  { id: 'gaps', label: 'Skill Gap Analyzer', icon: Target },
  { id: 'missions', label: 'Proof Missions', icon: FlaskConical },
  { id: 'passport', label: 'Skill Passport', icon: Award },
  { id: 'agent', label: 'AI Career Agent', icon: Bot },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  truthSummary,
  isSampleMode,
  onLoadSample,
  onResetBlank,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile();
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const content = (
    <div className="flex h-full flex-col bg-[#0B1120] border-r border-slate-800/80 text-slate-200">
      {/* Brand Header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-6 pb-5 border-b border-slate-800/70">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-sm">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              CareerOS PROOF
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Don't Just Claim Skills. Prove Them.
          </p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600/15 text-white border border-blue-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-blue-400' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Truth Engine Live Summary */}
      <div className="px-4 py-4 border-t border-slate-800/70 space-y-3">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Skill Truth Engine</span>
          <Compass className="h-3.5 w-3.5 text-violet-400" />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md bg-[#0F172A] border border-slate-800/80 py-2 px-1">
            <div className="font-mono text-sm font-semibold text-slate-200 tabular-nums">
              {truthSummary.claimed.length}
            </div>
            <div className="text-[11px] text-slate-400 truncate">Claimed</div>
          </div>
          <div className="rounded-md bg-[#0F172A] border border-blue-500/25 py-2 px-1">
            <div className="font-mono text-sm font-semibold text-blue-400 tabular-nums">
              {truthSummary.demonstrated.length}
            </div>
            <div className="text-[11px] text-slate-400 truncate">Proven</div>
          </div>
          <div className="rounded-md bg-[#0F172A] border border-violet-500/25 py-2 px-1">
            <div className="font-mono text-sm font-semibold text-violet-400 tabular-nums">
              {truthSummary.projectBacked.length}
            </div>
            <div className="text-[11px] text-slate-400 truncate">Projects</div>
          </div>
        </div>

        {/* Workspace Mode Controls */}
        <div className="pt-2 border-t border-slate-800/60 space-y-2">
          <div className="text-[11px] text-slate-400">
            {isSampleMode ? 'Active mode: Sample student data' : 'Active mode: Custom student profile'}
          </div>
          <div className="flex items-center gap-2">
            {isSampleMode ? (
              <button
                type="button"
                onClick={onResetBlank}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Start My Own Profile
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  Load Sample
                </button>
                <button
                  type="button"
                  onClick={onResetBlank}
                  className="rounded-md border border-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
                >
                  Clear
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div
          id="mobile-sidebar-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{content}</aside>
        </div>
      )}
    </>
  );
};
