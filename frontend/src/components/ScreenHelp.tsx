import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, HelpCircle, X, ArrowRight } from 'lucide-react';
import { getScreenGuide } from '../config/screenProfiles';
import { useScreenProfile } from '../context/ScreenProfileContext';

interface ScreenHelpProps {
  tab: string;
}

export const ScreenHelp: React.FC<ScreenHelpProps> = ({ tab }) => {
  const { profile, guideOpen, setGuideOpen } = useScreenProfile();
  const navigate = useNavigate();
  const guide = getScreenGuide(tab);
  const [open, setOpen] = useState(profile.helpMode === 'callout');

  useEffect(() => {
    setOpen(profile.helpMode === 'callout');
    setGuideOpen(false);
  }, [tab, profile.helpMode, setGuideOpen]);

  useEffect(() => {
    if (guideOpen) setOpen(true);
  }, [guideOpen]);

  if (!guide) return null;

  const isAccordion = profile.helpMode === 'accordion';
  const isCompact = profile.density === 'compact';

  if (isAccordion) {
    return (
      <section className="mb-3" aria-label={`Ajuda: ${guide.title}`}>
        <button
          type="button"
          onClick={() => setOpen(prev => !prev)}
          aria-expanded={open}
          className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-amber-400/25 bg-amber-400/5 text-amber-300 text-xs font-bold cursor-pointer"
        >
          <span className="flex items-center gap-2 min-w-0">
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span className="truncate">Como usar esta tela</span>
          </span>
          {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
        </button>
        {open && (
          <div className="mt-2 p-3 rounded-xl border border-slate-800 bg-slate-900/80 text-xs text-slate-300 space-y-2">
            <p className="font-bold text-white">{guide.title}</p>
            <p className="text-slate-400">{guide.summary}</p>
            <ol className="space-y-1.5 list-decimal list-inside text-slate-300">
              {guide.steps.map(step => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {guide.action && (
              <button
                type="button"
                onClick={() => navigate(guide.action!.path)}
                className="min-h-[44px] w-full rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-300 font-bold px-3 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {guide.action.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  if (!open) return null;

  return (
    <section
      aria-label={`Ajuda: ${guide.title}`}
      className={`mb-4 rounded-2xl border border-amber-400/20 bg-gradient-to-r from-amber-500/[0.06] to-slate-900/60 ${
        isCompact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-orbitron font-bold uppercase tracking-wider text-amber-300">
              Guia rápido · {guide.title}
            </h2>
            <p className={`text-slate-300 mt-0.5 ${isCompact ? 'text-xs' : 'text-sm'}`}>
              {guide.summary}
            </p>
            <ul
              className={`mt-2 grid gap-x-5 gap-y-1 text-slate-400 ${
                profile.columns.charts > 1 ? 'grid-cols-2' : 'grid-cols-1'
              } ${isCompact ? 'text-xs' : 'text-xs sm:text-sm'}`}
            >
              {guide.steps.map((step, index) => (
                <li key={step} className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold">{index + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
            {guide.action && (
              <button
                type="button"
                onClick={() => navigate(guide.action!.path)}
                className="mt-2.5 min-h-[44px] px-3 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {guide.action.label}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setGuideOpen(false);
          }}
          aria-label="Fechar guia desta tela"
          title="Fechar guia"
          className="touch-target rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
