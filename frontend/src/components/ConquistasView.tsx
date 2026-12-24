import React from 'react';
import { useJogador } from '../context/JogadorContext';
import { INITIAL_CONQUISTAS, SECURITY_CHALLENGES } from '../data/mockData';
import { calcularConquistasDesbloqueadas } from '../utils/duelLogic';
import { Trophy, CheckCircle, Lock, Award, Zap, Flame, Crown, Dumbbell, ShieldCheck, Swords } from 'lucide-react';

export const ConquistasView: React.FC = () => {
  const { totalTreinos, nivel, desafiosResolvidos, duelosHistorico } = useJogador();

  const conquistasCalculadas = calcularConquistasDesbloqueadas({
    conquistasBase: INITIAL_CONQUISTAS,
    totalTreinos,
    nivel,
    desafiosResolvidos,
    challengesCatalog: SECURITY_CHALLENGES,
    duelosHistorico: duelosHistorico || [],
  });

  const iconeMap: Record<string, React.ReactNode> = {
    Footprints: <Award className="w-6 h-6 text-amber-400" />,
    Dumbbell: <Dumbbell className="w-6 h-6 text-rose-400" />,
    Flame: <Flame className="w-6 h-6 text-orange-400" />,
    Zap: <Zap className="w-6 h-6 text-yellow-400" />,
    Crown: <Crown className="w-6 h-6 text-amber-300" />,
    ShieldCheck: <ShieldCheck className="w-6 h-6 text-cyan-400" />,
    Swords: <Swords className="w-6 h-6 text-purple-400" />,
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-orbitron tracking-widest uppercase mb-1">
            <Trophy className="w-4 h-4" /> HALL DAS CONQUISTAS & MÉRITOS
          </div>
          <h1 className="text-xl sm:text-3xl font-orbitron font-extrabold text-white">
            CONQUISTAS DO CAÇADOR
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Desbloqueie marcos lendários completando treinos e desafios de segurança ao longo de sua jornada.
          </p>
        </div>
        <div className="w-full md:w-auto bg-amber-500/10 border border-amber-500/30 px-4 py-3 rounded-xl flex items-center gap-3 shrink-0">
          <Trophy className="w-6 h-6 text-amber-400" />
          <div>
            <span className="text-xs text-slate-400 block font-orbitron">Conquistas Desbloqueadas</span>
            <span className="text-lg font-bold font-orbitron text-amber-400">
              {conquistasCalculadas.filter(c => c.desbloqueada).length} / {conquistasCalculadas.length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {conquistasCalculadas.map(conquista => (
          <div
            key={conquista.id}
            className={`border rounded-2xl p-4 sm:p-5 flex items-start gap-3 sm:gap-4 transition-all ${
              conquista.desbloqueada
                ? 'bg-slate-900 border-amber-500/40 shadow-lg shadow-amber-500/5'
                : 'bg-slate-900/50 border-slate-800 opacity-60'
            }`}
          >
            <div className={`p-3 rounded-xl flex-shrink-0 ${conquista.desbloqueada ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-slate-800 border border-slate-700'}`}>
              {iconeMap[conquista.icone] || <Award className="w-6 h-6 text-slate-400" />}
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="font-orbitron font-bold text-base text-white">{conquista.titulo}</h4>
                {conquista.desbloqueada ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">{conquista.descricao}</p>
              <div className="pt-2">
                <span className={`text-[10px] font-orbitron px-2 py-0.5 rounded font-semibold ${
                  conquista.desbloqueada ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-500'
                }`}>
                  {conquista.desbloqueada ? 'CONQUISTADO' : 'BLOQUEADO'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
