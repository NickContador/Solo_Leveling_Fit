import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Layers,
  Plus,
  Play,
  Clock,
  Dumbbell,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit2,
  CheckCircle2,
  Search,
  Sparkles,
  Tag,
  ArrowRight,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { RotinaTreino, RotinaExercicioItem } from '../types';

export const RoutinesView: React.FC = () => {
  const navigate = useNavigate();
  const {
    rotinas,
    criarRotina,
    removerRotina,
    iniciarSessaoTreino,
    catalogoExercicios,
    sessaoAtiva,
  } = useJogador();

  const [filtroTag, setFiltroTag] = useState('Todos');
  const [rotinaExpandidaId, setRotinaExpandidaId] = useState<string | null>(rotinas[0]?.id || null);

  // Modal: Create Routine
  const [modalCriar, setModalCriar] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novaDescricao, setNovaDescricao] = useState('');
  const [novasTags, setNovasTags] = useState('Hipertrofia, Força');
  const [exerciciosSelecionados, setExerciciosSelecionados] = useState<RotinaExercicioItem[]>([]);
  const [buscaExercicioModal, setBuscaExercicioModal] = useState('');

  const tagsUnicas = ['Todos', 'PPL', 'Upper/Lower', 'Full Body', 'Hipertrofia', 'Força'];

  const rotinasFiltradas = rotinas.filter(r => {
    if (filtroTag === 'Todos') return true;
    return r.tags.some(t => t.toLowerCase().includes(filtroTag.toLowerCase()));
  });

  const handleIniciarRotina = (rotina: RotinaTreino) => {
    if (sessaoAtiva) {
      if (!window.confirm('Já existe uma sessão de treino em andamento. Deseja substituí-la por esta rotina?')) {
        return;
      }
    }
    iniciarSessaoTreino(rotina.id, rotina.nome);
    navigate('/treinos');
  };

  const handleSalvarNovaRotina = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim()) return;

    const tagsArray = novasTags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    criarRotina({
      nome: novoNome.trim(),
      descricao: novaDescricao.trim() || 'Rotina personalizada',
      tags: tagsArray.length > 0 ? tagsArray : ['Personalizado'],
      exercicios: exerciciosSelecionados,
    });

    setModalCriar(false);
    setNovoNome('');
    setNovaDescricao('');
    setExerciciosSelecionados([]);
  };

  const adicionarExercicioARotina = (exId: string) => {
    const exCat = catalogoExercicios.find(c => c.id === exId);
    if (!exCat) return;

    const novoItem: RotinaExercicioItem = {
      exercicioId: exCat.id,
      nome: exCat.nome,
      grupoMuscular: exCat.grupoMuscular,
      seriesSugeridas: 3,
      repsSugeridas: '10-12 reps',
      descansoPadraoSegundos: exCat.descansoPadraoSegundos || 90,
    };

    setExerciciosSelecionados(prev => [...prev, novoItem]);
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" /> Gerenciador de Divisões & Rotinas
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white">
            Rotinas de Treino (Splits Solo Legends)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Escolha um programa consagrado (PPL, Upper/Lower, Full Body) ou monte sua própria divisão.
          </p>
        </div>

        <button
          onClick={() => setModalCriar(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Criar Nova Rotina
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
        {tagsUnicas.map(tag => (
          <button
            key={tag}
            onClick={() => setFiltroTag(tag)}
            className={`px-4 py-2 rounded-xl font-bold transition-colors ${
              filtroTag === tag
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Routines Grid / List */}
      <div className="space-y-4">
        {rotinasFiltradas.map(rotina => {
          const expandida = rotinaExpandidaId === rotina.id;

          return (
            <div
              key={rotina.id}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl transition-all"
            >
              {/* Header row */}
              <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-xl font-bold text-white">
                      {rotina.nome}
                    </h3>
                    <div className="flex items-center flex-wrap gap-1">
                      {rotina.tags.map(t => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-emerald-400 border border-emerald-500/20"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-slate-400 text-xs sm:text-sm">
                    {rotina.descricao}
                  </p>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <button
                    onClick={() => handleIniciarRotina(rotina)}
                    className="flex-1 md:flex-none justify-center flex items-center gap-2 px-4 py-2 min-h-[42px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" /> Iniciar Treino
                  </button>

                  <button
                    onClick={() => setRotinaExpandidaId(expandida ? null : rotina.id)}
                    className="p-2.5 min-h-[42px] min-w-[42px] flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                    title={expandida ? 'Recolher' : 'Ver exercícios'}
                  >
                    {expandida ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Expanded Exercises Details */}
              {expandida && (
                <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-slate-800/80 bg-slate-950/40">
                  <span className="text-[11px] uppercase font-bold text-slate-500 tracking-wider block mb-3">
                    Exercícios Planejados ({rotina.exercicios.length})
                  </span>

                  <div className="space-y-2">
                    {rotina.exercicios.map((item, idx) => {
                      const exCat = catalogoExercicios.find(c => c.id === item.exercicioId);
                      const nomeExercicio = exCat?.nome || item.nome;
                      const grupoExercicio = exCat?.grupoMuscular || item.grupoMuscular;
                      return (
                        <div
                          key={idx}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 p-3 rounded-xl bg-slate-900 border border-slate-800/70 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400 shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <span className="font-bold text-white block truncate">{nomeExercicio}</span>
                              <span className="text-xs text-slate-400">{grupoExercicio}</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 text-xs font-mono text-slate-300 pl-9 sm:pl-0">
                            <span className="bg-slate-800/80 px-2 py-1 rounded border border-slate-700">
                              {item.seriesSugeridas} séries &times; {item.repsSugeridas}
                            </span>
                            <span className="text-slate-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {item.descansoPadraoSegundos}s
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-end">
                    <button
                      onClick={() => {
                        if (window.confirm(`Deseja excluir a rotina "${rotina.nome}"?`)) {
                          removerRotina(rotina.id);
                        }
                      }}
                      className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Excluir esta rotina
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal: Create Routine */}
      {modalCriar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">Criar Nova Rotina</h3>
                <p className="text-xs text-slate-400">Defina o nome da rotina e adicione os exercícios desejados</p>
              </div>
              <button
                onClick={() => setModalCriar(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarNovaRotina} className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                  Nome da Rotina *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Treino de Ombros & Braços"
                  value={novoNome}
                  onChange={e => setNovoNome(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                  Descrição ou Objetivo
                </label>
                <input
                  type="text"
                  placeholder="Ex: Foco no deltoide medial e pico do bíceps"
                  value={novaDescricao}
                  onChange={e => setNovaDescricao(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1">
                  Tags (separadas por vírgula)
                </label>
                <input
                  type="text"
                  placeholder="Ex: Hipertrofia, Braços, 4 Dias"
                  value={novasTags}
                  onChange={e => setNovasTags(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Added exercises list */}
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400 block mb-2">
                  Exercícios na Rotina ({exerciciosSelecionados.length})
                </span>

                <div className="space-y-2 mb-3">
                  {exerciciosSelecionados.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-white block">{item.nome}</span>
                        <span className="text-slate-400">{item.grupoMuscular}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={item.seriesSugeridas}
                          onChange={e => {
                            const val = parseInt(e.target.value, 10) || 3;
                            setExerciciosSelecionados(prev =>
                              prev.map((it, i) => (i === idx ? { ...it, seriesSugeridas: val } : it))
                            );
                          }}
                          className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-1 text-center font-mono text-white"
                          title="Séries"
                        />
                        <span className="text-slate-500">séries</span>

                        <button
                          type="button"
                          onClick={() => {
                            setExerciciosSelecionados(prev => prev.filter((_, i) => i !== idx));
                          }}
                          className="p-1 text-slate-500 hover:text-rose-400"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick exercise selector */}
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase">
                    Adicionar Exercício da Biblioteca
                  </span>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Pesquisar..."
                      value={buscaExercicioModal}
                      onChange={e => setBuscaExercicioModal(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                  </div>

                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {catalogoExercicios
                      .filter(c => c.nome.toLowerCase().includes(buscaExercicioModal.toLowerCase()))
                      .slice(0, 10)
                      .map(ex => (
                        <div
                          key={ex.id}
                          onClick={() => adicionarExercicioARotina(ex.id)}
                          className="flex items-center justify-between p-2 rounded hover:bg-slate-800/80 cursor-pointer text-xs transition-colors"
                        >
                          <span className="text-slate-200">{ex.nome}</span>
                          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            + Adicionar
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalCriar(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-emerald-500/20"
                >
                  Salvar Rotina
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
