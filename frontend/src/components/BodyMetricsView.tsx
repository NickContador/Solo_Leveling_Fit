import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Scale,
  Plus,
  TrendingDown,
  TrendingUp,
  Calendar,
  Activity,
  Trash2,
  CheckCircle2,
  X,
  LineChart as LineChartIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { MedidaCorporal } from '../types';

export const BodyMetricsView: React.FC = () => {
  const {
    medidasCorporais,
    adicionarMedidaCorporal,
    removerMedidaCorporal,
  } = useJogador();

  const [modalNovo, setModalNovo] = useState(false);
  const [dataInput, setDataInput] = useState(new Date().toISOString().split('T')[0]);
  const [pesoInput, setPesoInput] = useState('');
  const [bfInput, setBfInput] = useState('');
  const [cinturaInput, setCinturaInput] = useState('');
  const [peitoralInput, setPeitoralInput] = useState('');
  const [bracoDInput, setBracoDInput] = useState('');
  const [bracoEInput, setBracoEInput] = useState('');
  const [coxaDInput, setCoxaDInput] = useState('');
  const [notasInput, setNotasInput] = useState('');

  // Sort chronological for chart
  const dadosGrafico = [...medidasCorporais]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map(m => ({
      data: m.data.slice(5), // 'MM-DD'
      peso: m.pesoKg,
      gordura: m.gorduraPercentual || null,
      cintura: m.cinturaCm || null,
      peitoral: m.peitoralCm || null,
      braco: m.bracoDireitoCm || null,
    }));

  const maisRecente = medidasCorporais[0];
  const maisAntiga = medidasCorporais[medidasCorporais.length - 1];

  const deltaPeso = maisRecente && maisAntiga
    ? Math.round((maisRecente.pesoKg - maisAntiga.pesoKg) * 10) / 10
    : 0;

  const deltaBf = maisRecente?.gorduraPercentual && maisAntiga?.gorduraPercentual
    ? Math.round((maisRecente.gorduraPercentual - maisAntiga.gorduraPercentual) * 10) / 10
    : 0;

  const handleSalvarMedida = (e: React.FormEvent) => {
    e.preventDefault();
    const pesoNum = parseFloat(pesoInput.replace(',', '.'));
    if (!pesoNum || pesoNum <= 0) return;

    const nova: Omit<MedidaCorporal, 'id'> = {
      data: dataInput,
      pesoKg: pesoNum,
      gorduraPercentual: bfInput ? parseFloat(bfInput.replace(',', '.')) : undefined,
      cinturaCm: cinturaInput ? parseFloat(cinturaInput.replace(',', '.')) : undefined,
      peitoralCm: peitoralInput ? parseFloat(peitoralInput.replace(',', '.')) : undefined,
      bracoDireitoCm: bracoDInput ? parseFloat(bracoDInput.replace(',', '.')) : undefined,
      bracoEsquerdoCm: bracoEInput ? parseFloat(bracoEInput.replace(',', '.')) : undefined,
      coxaDireitaCm: coxaDInput ? parseFloat(coxaDInput.replace(',', '.')) : undefined,
      notas: notasInput.trim() || undefined,
    };

    adicionarMedidaCorporal(nova);
    setModalNovo(false);
    setPesoInput('');
    setBfInput('');
    setCinturaInput('');
    setPeitoralInput('');
    setBracoDInput('');
    setBracoEInput('');
    setCoxaDInput('');
    setNotasInput('');
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Scale className="w-4 h-4" /> Composição Corporal & Antropometria
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white">
            Medidas Corporais & Peso (Body Tracker)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Monitore a evolução do seu peso, taxa de gordura e circunferências musculares ao longo das semanas.
          </p>
        </div>

        <button
          onClick={() => setModalNovo(true)}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nova Medição
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-slate-400">Peso Atual</span>
            <Scale className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-mono text-3xl font-black text-white mt-2">
            {maisRecente ? `${maisRecente.pesoKg} kg` : '—'}
          </div>
          <div className="flex items-center gap-1.5 text-xs mt-2 font-mono">
            {deltaPeso <= 0 ? (
              <span className="text-emerald-400 flex items-center">
                <TrendingDown className="w-3.5 h-3.5 mr-0.5" /> {deltaPeso} kg desde o início
              </span>
            ) : (
              <span className="text-indigo-400 flex items-center">
                <TrendingUp className="w-3.5 h-3.5 mr-0.5" /> +{deltaPeso} kg (ganho de massa)
              </span>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-slate-400">% Gordura (BF)</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-white mt-2">
            {maisRecente?.gorduraPercentual ? `${maisRecente.gorduraPercentual}%` : '—'}
          </div>
          <div className="flex items-center gap-1.5 text-xs mt-2 font-mono">
            {deltaBf <= 0 ? (
              <span className="text-emerald-400 flex items-center">
                <TrendingDown className="w-3.5 h-3.5 mr-0.5" /> {deltaBf}% gordura reduzida
              </span>
            ) : (
              <span className="text-slate-400">Estável</span>
            )}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold text-slate-400">Cintura Atual</span>
            <Calendar className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-white mt-2">
            {maisRecente?.cinturaCm ? `${maisRecente.cinturaCm} cm` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-2 font-mono">
            Último registro em {maisRecente ? new Date(maisRecente.data).toLocaleDateString() : '—'}
          </div>
        </div>
      </div>

      {/* Chart */}
      {dadosGrafico.length > 1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <LineChartIcon className="w-4 h-4 text-emerald-400" /> Evolução de Peso Corporal (kg)
            </h3>
            <span className="text-xs text-slate-400 font-mono">Histórico de Pesagens</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dadosGrafico} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="data" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: 12 }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Line
                  type="monotone"
                  dataKey="peso"
                  name="Peso (kg)"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#10b981', stroke: '#090d16', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Measurements History (Mobile Cards + Desktop Table) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white">Histórico de Medições</h3>

        <div className="md:hidden space-y-2.5">
          {medidasCorporais.map(item => (
            <div key={item.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono font-bold text-emerald-400 text-base">{item.pesoKg} kg</span>
                  <span className="text-xs text-slate-400">{new Date(item.data).toLocaleDateString()}</span>
                </div>
                <button
                  onClick={() => removerMedidaCorporal(item.id)}
                  className="touch-target text-slate-500 hover:text-rose-400 transition-colors cursor-pointer flex items-center justify-center"
                  aria-label="Excluir medição"
                  title="Excluir medição"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono text-slate-300">
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">BF: {item.gorduraPercentual ? `${item.gorduraPercentual}%` : '—'}</span>
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">Cintura: {item.cinturaCm ? `${item.cinturaCm}cm` : '—'}</span>
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">Peito: {item.peitoralCm ? `${item.peitoralCm}cm` : '—'}</span>
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">Braço D: {item.bracoDireitoCm ? `${item.bracoDireitoCm}cm` : '—'}</span>
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">Braço E: {item.bracoEsquerdoCm ? `${item.bracoEsquerdoCm}cm` : '—'}</span>
                <span className="bg-slate-900 px-2 py-1.5 rounded border border-slate-800">Coxa D/E: {item.coxaDireitaCm || item.coxaEsquerdaCm ? `${item.coxaDireitaCm ?? '—'}/${item.coxaEsquerdaCm ?? '—'}cm` : '—'}</span>
              </div>
              {item.notas && <p className="text-xs text-slate-400">{item.notas}</p>}
            </div>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-3">Data</th>
                <th className="py-2.5 px-3">Peso</th>
                <th className="py-2.5 px-3">BF %</th>
                <th className="py-2.5 px-3">Braço (D/E)</th>
                <th className="py-2.5 px-3">Peitoral</th>
                <th className="py-2.5 px-3">Cintura</th>
                <th className="py-2.5 px-3">Coxa</th>
                <th className="py-2.5 px-3">Notas</th>
                <th className="py-2.5 px-2 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
              {medidasCorporais.map(item => (
                <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 text-slate-300 font-sans font-medium">
                    {new Date(item.data).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-3 font-bold text-emerald-400 text-sm">
                    {item.pesoKg} kg
                  </td>
                  <td className="py-3 px-3 text-slate-300">
                    {item.gorduraPercentual ? `${item.gorduraPercentual}%` : '—'}
                  </td>
                  <td className="py-3 px-3 text-slate-300">
                    {item.bracoDireitoCm ? `${item.bracoDireitoCm}cm` : '—'} / {item.bracoEsquerdoCm ? `${item.bracoEsquerdoCm}cm` : '—'}
                  </td>
                  <td className="py-3 px-3 text-slate-300">
                    {item.peitoralCm ? `${item.peitoralCm}cm` : '—'}
                  </td>
                  <td className="py-3 px-3 text-slate-300">
                    {item.cinturaCm ? `${item.cinturaCm}cm` : '—'}
                  </td>
                  <td className="py-3 px-3 text-slate-300">
                    {item.coxaDireitaCm ? `${item.coxaDireitaCm}cm` : '—'}
                  </td>
                  <td className="py-3 px-3 font-sans text-slate-400 max-w-xs truncate">
                    {item.notas || '—'}
                  </td>
                  <td className="py-3 px-2 text-right">
                    <button
                      onClick={() => removerMedidaCorporal(item.id)}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      title="Excluir medição"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: New Measurement */}
      {modalNovo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md max-h-[92dvh] overflow-y-auto p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">Registrar Nova Medição</h3>
              <button onClick={() => setModalNovo(false)} className="p-1.5 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarMedida} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                  Data da Medição *
                </label>
                <input
                  type="date"
                  required
                  value={dataInput}
                  onChange={e => setDataInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    Peso (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="Ex: 78.5"
                    value={pesoInput}
                    onChange={e => setPesoInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    % Gordura (BF)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Ex: 15.2"
                    value={bfInput}
                    onChange={e => setBfInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    Cintura (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Ex: 82"
                    value={cinturaInput}
                    onChange={e => setCinturaInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    Peitoral (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Ex: 102"
                    value={peitoralInput}
                    onChange={e => setPeitoralInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    Braço D (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Ex: 37.5"
                    value={bracoDInput}
                    onChange={e => setBracoDInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                    Braço E (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="Ex: 37.0"
                    value={bracoEInput}
                    onChange={e => setBracoEInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                  Observações / Notas
                </label>
                <input
                  type="text"
                  placeholder="Ex: Em jejum após acordar"
                  value={notasInput}
                  onChange={e => setNotasInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalNovo(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-emerald-500/20"
                >
                  Salvar Medição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
