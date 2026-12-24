import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Calculator,
  Dumbbell,
  Award,
  Zap,
  TrendingUp,
  CheckCircle2,
  Info,
  Flame,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { calcular1RM, gerarTabelaPercentuais } from '../utils/oneRepMax';

interface Calculadora1RMProps {
  exercicioIdInicial?: string;
}

export const Calculadora1RM: React.FC<Calculadora1RMProps> = ({ exercicioIdInicial }) => {
  const {
    catalogoExercicios,
    recordesPessoais,
    salvarRecordePessoal,
  } = useJogador();

  const [exercicioSelecionadoId, setExercicioSelecionadoId] = useState<string>(
    exercicioIdInicial || 'ex_supino_reto'
  );

  // Initial load values based on selected exercise PR or standard 80kg x 8
  const prAtual = recordesPessoais[exercicioSelecionadoId];

  const [pesoKg, setPesoKg] = useState<number>(prAtual ? prAtual.cargaMaxKg : 80);
  const [reps, setReps] = useState<number>(prAtual ? prAtual.repeticoes : 8);
  const [salvoFeedback, setSalvoFeedback] = useState(false);

  const resultado1RM = calcular1RM(pesoKg, reps);
  const tabelaPercentuais = gerarTabelaPercentuais(resultado1RM.mediaEstimada);

  const handleMudarExercicio = (id: string) => {
    setExercicioSelecionadoId(id);
    const pr = recordesPessoais[id];
    if (pr) {
      setPesoKg(pr.cargaMaxKg);
      setReps(pr.repeticoes);
    }
    setSalvoFeedback(false);
  };

  const handleSalvarComoPR = () => {
    if (pesoKg <= 0 || reps <= 0) return;
    salvarRecordePessoal(exercicioSelecionadoId, pesoKg, reps);
    setSalvoFeedback(true);
    setTimeout(() => setSalvoFeedback(false), 3000);
  };

  const exInfo = catalogoExercicios.find(c => c.id === exercicioSelecionadoId);

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Calculator className="w-4 h-4" /> Calculadora de Força & Periodização
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white">
            Calculadora de 1RM (Repetição Máxima)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Estime sua força máxima teórica (1RM) através das fórmulas consagradas de Epley, Brzycki e Lombardi.
          </p>
        </div>

        {/* Exercise Quick Switcher */}
        <div className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center gap-2 w-full md:w-auto min-w-0">
          <Dumbbell className="w-4 h-4 text-emerald-400 ml-1 shrink-0" />
          <select
            value={exercicioSelecionadoId}
            onChange={e => handleMudarExercicio(e.target.value)}
            className="w-full min-w-0 bg-transparent text-sm font-bold text-white pr-2 py-1.5 focus:outline-none truncate"
          >
            {catalogoExercicios.map(ex => (
              <option key={ex.id} value={ex.id} className="bg-slate-900 text-white">
                {ex.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Left Column: Inputs & Results Card */}
        <div className="space-y-4 sm:space-y-6">
          {/* Inputs Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-5">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-emerald-400" /> Parâmetros da Série
            </h3>

            {/* Weight input */}
            <div>
              <div className="flex justify-between text-xs font-semibold uppercase text-slate-400 mb-1.5">
                <span>Carga Levantada (kg)</span>
                <span className="text-white font-mono">{pesoKg} kg</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="500"
                  value={pesoKg}
                  onChange={e => setPesoKg(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 font-mono text-lg font-bold text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              {/* Quick weight increments */}
              <div className="flex items-center gap-1.5 mt-2">
                {[-5, -2.5, +2.5, +5, +10].map(delta => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => setPesoKg(prev => Math.max(0, prev + delta))}
                    className="flex-1 min-h-[38px] py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </button>
                ))}
              </div>
            </div>

            {/* Repetitions input */}
            <div>
              <div className="flex justify-between text-xs font-semibold uppercase text-slate-400 mb-1.5">
                <span>Repetições Realizadas</span>
                <span className="text-white font-mono">{reps} reps</span>
              </div>
              <input
                type="number"
                min="1"
                max="30"
                value={reps}
                onChange={e => setReps(parseInt(e.target.value, 10) || 1)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 font-mono text-lg font-bold text-white focus:outline-none focus:border-emerald-500"
              />
              <div className="flex items-center gap-1.5 mt-2">
                {[1, 3, 5, 8, 10, 12].map(r => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReps(r)}
                    className={`flex-1 min-h-[38px] py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors cursor-pointer ${
                      reps === r
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400 font-bold'
                        : 'bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Save as PR Button */}
            <button
              onClick={handleSalvarComoPR}
              className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg ${
                salvoFeedback
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              {salvoFeedback ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Salvo no seu Perfil de Recordes!
                </>
              ) : (
                <>
                  <Award className="w-4 h-4" /> Salvar como meu Recorde Pessoal (PR)
                </>
              )}
            </button>
          </div>

          {/* Consensus Score Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden text-center">
            <span className="text-xs uppercase font-bold text-emerald-400 tracking-widest block mb-1">
              Estimativa Consolidada de 1RM
            </span>
            <div className="font-mono text-4xl sm:text-6xl font-black text-white my-3 flex items-baseline justify-center gap-2">
              <span>{resultado1RM.mediaEstimada}</span>
              <span className="text-xl text-slate-400 font-normal">kg</span>
            </div>
            <p className="text-xs text-slate-400">
              Baseado no exercício: <strong className="text-white">{exInfo?.nome || 'Exercício'}</strong>
            </p>

            {/* Scientific Formulas Breakdown */}
            <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 mt-5 pt-4 border-t border-slate-800 text-xs font-mono">
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 flex items-center justify-between xs:block">
                <span className="text-slate-500 block text-[11px] uppercase">Epley</span>
                <span className="font-bold text-slate-200">{resultado1RM.epley} kg</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 flex items-center justify-between xs:block">
                <span className="text-slate-500 block text-[11px] uppercase">Brzycki</span>
                <span className="font-bold text-slate-200">{resultado1RM.brzycki} kg</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800 flex items-center justify-between xs:block">
                <span className="text-slate-500 block text-[11px] uppercase">Lombardi</span>
                <span className="font-bold text-slate-200">{resultado1RM.lombardi} kg</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Training Load Percentage Table */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" /> Tabela de Cargas por Percentual
              </h3>
              <p className="text-xs text-slate-400">
                Utilize as faixas percentuais para periodização de força, potência e hipertrofia.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <th className="py-2.5 px-3">% 1RM</th>
                  <th className="py-2.5 px-3">Carga Sugerida</th>
                  <th className="py-2.5 px-3">Repetições Alvo</th>
                  <th className="py-2.5 px-3">Zona de Adaptação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {tabelaPercentuais.map(item => {
                  const ehHipertrofia = item.zonaTreino === 'Hipertrofia Ideal';
                  const ehForca = item.zonaTreino.includes('Força');

                  return (
                    <tr key={item.percentual} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-slate-300">
                        {item.percentual}%
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white text-base">
                        {item.cargaKg} <span className="text-xs font-normal text-slate-400">kg</span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {item.repsEstimadas}
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            ehForca
                              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                              : ehHipertrofia
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                              : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                          }`}
                        >
                          {item.zonaTreino}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-start gap-3 text-xs text-slate-400 mt-4">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p>
              <strong>Dica de Periodização:</strong> Para ganhos contínuos de hipertrofia com segurança articular, realize 70% a 80% do volume na faixa de 75% a 80% de 1RM (8 a 10 repetições), reservando cargas acima de 85% para blocos de choque de força de 2 a 3 semanas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
