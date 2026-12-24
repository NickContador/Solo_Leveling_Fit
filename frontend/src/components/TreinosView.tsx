import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  RefreshCw,
  Plus,
  Edit3,
  CheckCircle2,
  Dumbbell,
  Trash2,
  Flame,
  FileCode,
  Download,
  FolderPlus,
  Layers,
  ChevronRight,
  UserCheck,
  Target,
  Clock,
  Sparkles,
  Info,
  Calendar,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Exercicio, CategoriaTreino } from '../types';

export const TreinosView: React.FC = () => {
  const navigate = useNavigate();
  const {
    categoriasTreino,
    dadosGerais,
    treinoAtivoId,
    setTreinoAtivoId,
    criarCategoriaTreino,
    editarFocoCategoriaTreino,
    removerCategoriaTreino,
    adicionarExercicioEmTreino,
    ajustarCargaExercicio,
    removerExercicio,
    alternarConcluidoExercicio,
    atualizarDadosGerais,
    exportarFichaCacadorJson,
    ultimaSincronizacao,
  } = useJogador();

  // Modais
  const [modalNovoTreino, setModalNovoTreino] = useState(false);
  const [novaLetra, setNovaLetra] = useState('');
  const [novoFocoTreino, setNovoFocoTreino] = useState('');

  const [modalNovoExercicio, setModalNovoExercicio] = useState(false);
  const [treinoDestinoId, setTreinoDestinoId] = useState(treinoAtivoId === 'todos' ? categoriasTreino[0]?.id || '' : treinoAtivoId);
  const [nomeEx, setNomeEx] = useState('');
  const [seriesEx, setSeriesEx] = useState('4');
  const [repsEx, setRepsEx] = useState('10');
  const [cargaEx, setCargaEx] = useState('60');
  const [obsEx, setObsEx] = useState('');

  const [modalAjustarCarga, setModalAjustarCarga] = useState<Exercicio | null>(null);
  const [novaCargaInput, setNovaCargaInput] = useState('');

  const [modalEditarFoco, setModalEditarFoco] = useState<CategoriaTreino | null>(null);
  const [novoFocoTexto, setNovoFocoTexto] = useState('');

  const [modalDadosGerais, setModalDadosGerais] = useState(false);
  const [editNome, setEditNome] = useState(dadosGerais?.nome || 'Caçador Shadow');
  const [editIdade, setEditIdade] = useState(dadosGerais?.idade || '25');
  const [editNivel, setEditNivel] = useState<'iniciante' | 'intermediario' | 'avancado'>(dadosGerais?.nivel || 'iniciante');
  const [editObjetivo, setEditObjetivo] = useState(dadosGerais?.objetivo || '');

  // Categoria ativa
  const categoriaAtiva = categoriasTreino.find(c => c.id === treinoAtivoId);
  const listaExibirCategorias = treinoAtivoId === 'todos' ? categoriasTreino : (categoriaAtiva ? [categoriaAtiva] : categoriasTreino);

  const handleCriarTreino = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaLetra.trim()) return;
    const sucesso = criarCategoriaTreino(novaLetra.trim(), novoFocoTreino.trim());
    if (sucesso) {
      setModalNovoTreino(false);
      setNovaLetra('');
      setNovoFocoTreino('');
    } else {
      alert(`⚠️ Treino ${novaLetra.toUpperCase()} já existe!`);
    }
  };

  const handleAdicionarExercicio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeEx.trim()) return;

    const cargaNum = parseFloat(cargaEx.replace(',', '.')) || 0;
    adicionarExercicioEmTreino(treinoDestinoId || treinoAtivoId, {
      nome: nomeEx.trim(),
      series: seriesEx.trim() || '3',
      repeticoes: repsEx.trim() || '10',
      carga: cargaNum,
      carga_intensidade: cargaEx.includes('kg') ? cargaEx : `${cargaEx}kg`,
      observacoes: obsEx.trim(),
      observacao: obsEx.trim(),
    });

    setModalNovoExercicio(false);
    setNomeEx('');
    setObsEx('');
  };

  const handleSalvarCarga = () => {
    if (modalAjustarCarga) {
      const cargaLimpa = novaCargaInput.trim();
      const num = parseFloat(cargaLimpa.replace(',', '.'));
      ajustarCargaExercicio(modalAjustarCarga.id, isNaN(num) ? 0 : num, cargaLimpa.includes('kg') ? cargaLimpa : `${cargaLimpa}kg`);
      setModalAjustarCarga(null);
      setNovaCargaInput('');
    }
  };

  const handleSalvarFoco = () => {
    if (modalEditarFoco && novoFocoTexto.trim()) {
      editarFocoCategoriaTreino(modalEditarFoco.id, novoFocoTexto.trim());
      setModalEditarFoco(null);
    }
  };

  const handleSalvarDadosGerais = (e: React.FormEvent) => {
    e.preventDefault();
    atualizarDadosGerais({
      nome: editNome.trim(),
      idade: editIdade.trim(),
      nivel: editNivel,
      objetivo: editObjetivo.trim(),
    });
    setModalDadosGerais(false);
  };

  const handleBaixarJson = () => {
    const jsonContent = exportarFichaCacadorJson();
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ficha_cacador.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBaixarPython = () => {
    window.open('/ficha_cacador.py', '_blank');
  };

  // Métricas gerais
  const totalExercicios = categoriasTreino.reduce((acc, cat) => acc + cat.exercicios.length, 0);
  const totalConcluidos = categoriasTreino.reduce(
    (acc, cat) => acc + cat.exercicios.filter(ex => ex.concluidoHoje).length,
    0
  );
  const porcentagemGeral = totalExercicios > 0 ? Math.round((totalConcluidos / totalExercicios) * 100) : 0;

  return (
    <div className="space-y-5 sm:space-y-6 pb-24 max-w-6xl mx-auto">
      {/* CARD DE DADOS GERAIS DO CAÇADOR (Base do script Python) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden backdrop-blur-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-400 font-bold shrink-0">
              🏹
            </div>
            <div>
              <div className="text-[11px] font-orbitron uppercase tracking-widest text-amber-400 font-semibold flex items-center gap-2">
                <span>FICHA DE ATIVIDADES DO CAÇADOR</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <h2 className="text-lg sm:text-2xl font-orbitron font-extrabold text-white tracking-wide">
                {dadosGerais?.nome || 'Caçador Shadow'}
              </h2>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
            <button
              onClick={() => {
                setEditNome(dadosGerais?.nome || 'Caçador Shadow');
                setEditIdade(dadosGerais?.idade || '25');
                setEditNivel(dadosGerais?.nivel || 'iniciante');
                setEditObjetivo(dadosGerais?.objetivo || '');
                setModalDadosGerais(true);
              }}
              className="flex-1 sm:flex-none justify-center min-h-[42px] px-3.5 py-2 text-xs font-orbitron bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-400" /> Editar Dados
            </button>

            <button
              onClick={() => navigate('/sincronizar')}
              className="flex-1 sm:flex-none justify-center min-h-[42px] px-4 py-2 text-xs font-orbitron font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl flex items-center gap-1.5 shadow-md shadow-amber-400/20 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 animate-spin-slow" /> Sincronizar Ficha
            </button>
          </div>
        </div>

        {/* Informações detalhadas do Caçador */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <span className="text-[10px] uppercase font-orbitron text-slate-400 block mb-1">Idade</span>
            <span className="text-white font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" /> {dadosGerais?.idade || '25'} anos
            </span>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <span className="text-[10px] uppercase font-orbitron text-slate-400 block mb-1">Classificação</span>
            <span className="text-amber-300 font-orbitron font-bold text-xs uppercase flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-amber-400" /> {dadosGerais?.nivel || 'iniciante'}
            </span>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <span className="text-[10px] uppercase font-orbitron text-slate-400 block mb-1">Data Início</span>
            <span className="text-slate-300 font-mono text-xs flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" /> {dadosGerais?.data_inicio || '10/09/2026'}
            </span>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <span className="text-[10px] uppercase font-orbitron text-slate-400 block mb-1">Missão de Hoje</span>
            <span className="text-emerald-400 font-orbitron font-bold text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> {totalConcluidos}/{totalExercicios} ({porcentagemGeral}%)
            </span>
          </div>
        </div>

        {dadosGerais?.objetivo && (
          <div className="mt-3 bg-slate-950/40 px-3.5 py-2.5 rounded-xl border border-slate-800/50 flex items-center gap-2 text-xs text-slate-300">
            <Target className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span className="font-semibold text-slate-400">Objetivo Principal:</span>
            <span>{dadosGerais.objetivo}</span>
          </div>
        )}
      </div>

      {/* NAVEGAÇÃO ENTRE CATEGORIAS DE TREINO (Treino A, Treino B, Treino C...) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-orbitron font-bold uppercase tracking-wider text-slate-200">
              Categorias de Treino
            </h3>
            <span className="text-xs text-slate-400 font-mono">({categoriasTreino.length} cadastradas)</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => {
                // Sugere a próxima letra disponível
                const letrasUsadas = new Set(categoriasTreino.map(c => c.letra.toUpperCase()));
                const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                let proxima = 'D';
                for (const char of alfabeto) {
                  if (!letrasUsadas.has(char)) {
                    proxima = char;
                    break;
                  }
                }
                setNovaLetra(proxima);
                setNovoFocoTreino('');
                setModalNovoTreino(true);
              }}
              className="flex-1 sm:flex-none justify-center min-h-[42px] px-3.5 py-2 text-xs font-orbitron font-semibold text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" /> Criar Treino
            </button>

            <button
              onClick={() => {
                setTreinoDestinoId(treinoAtivoId === 'todos' ? categoriasTreino[0]?.id || '' : treinoAtivoId);
                setModalNovoExercicio(true);
              }}
              className="flex-1 sm:flex-none justify-center min-h-[42px] px-3.5 py-2 text-xs font-orbitron font-bold text-amber-950 bg-amber-400 hover:bg-amber-500 rounded-xl flex items-center gap-1.5 shadow-md shadow-amber-400/20 transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Adicionar Exercício
            </button>
          </div>
        </div>

        {/* Abas horizontais de Treinos */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {categoriasTreino.map(cat => {
            const isAtivo = treinoAtivoId === cat.id;
            const concluidos = cat.exercicios.filter(e => e.concluidoHoje).length;
            const total = cat.exercicios.length;
            const completo = total > 0 && concluidos === total;

            return (
              <button
                key={cat.id}
                onClick={() => setTreinoAtivoId(cat.id)}
                className={`px-4 py-3 rounded-xl font-orbitron text-left transition-all flex-shrink-0 cursor-pointer border ${
                  isAtivo
                    ? 'bg-amber-400/10 border-amber-400/60 shadow-lg shadow-amber-400/10'
                    : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black uppercase ${isAtivo ? 'text-amber-400' : 'text-slate-300'}`}>
                    📁 {cat.nome}
                  </span>
                  {completo && <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/20 px-1.5 py-0.5 rounded">DONE</span>}
                </div>
                <div className="text-[11px] text-slate-400 truncate max-w-[170px] mt-0.5">
                  {cat.foco || 'Sem foco'}
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-slate-400">
                  <span className={concluidos > 0 ? 'text-emerald-400 font-bold' : ''}>
                    {concluidos}/{total} concluídos
                  </span>
                </div>
              </button>
            );
          })}

          <button
            onClick={() => setTreinoAtivoId('todos')}
            className={`px-4 py-3 rounded-xl font-orbitron text-left transition-all flex-shrink-0 cursor-pointer border ${
              treinoAtivoId === 'todos'
                ? 'bg-amber-400/10 border-amber-400/60 shadow-lg shadow-amber-400/10'
                : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-black uppercase text-slate-300">
              📂 Todos os Treinos
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Visão Completa
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-1">
              {totalExercicios} exercícios
            </div>
          </button>
        </div>
      </div>

      {/* EXIBIÇÃO DOS TREINOS SELECIONADOS */}
      <div className="space-y-6">
        {listaExibirCategorias.map(cat => {
          const total = cat.exercicios.length;
          const concluidos = cat.exercicios.filter(e => e.concluidoHoje).length;
          const pct = total > 0 ? Math.round((concluidos / total) * 100) : 0;

          return (
            <div key={cat.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
              {/* Cabeçalho da Categoria */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center font-orbitron font-extrabold text-amber-400">
                    {cat.letra}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-orbitron font-extrabold text-white">
                        {cat.nome}
                      </h4>
                      <button
                        onClick={() => {
                          setModalEditarFoco(cat);
                          setNovoFocoTexto(cat.foco);
                        }}
                        className="text-xs text-slate-400 hover:text-amber-400 p-1 transition-colors cursor-pointer"
                        title="Editar Foco"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                      <span className="font-semibold text-cyan-400">Foco:</span>
                      <span className="text-slate-300">{cat.foco}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs font-orbitron font-bold text-slate-300">
                      {concluidos}/{total} ({pct}%)
                    </span>
                    <div className="w-28 bg-slate-800 h-1.5 rounded-full overflow-hidden mt-1">
                      <div
                        className="bg-emerald-400 h-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                  </div>

                  {categoriasTreino.length > 1 && (
                    <button
                      onClick={() => {
                        if (confirm(`Deseja realmente remover o ${cat.nome} e seus ${total} exercícios?`)) {
                          removerCategoriaTreino(cat.id);
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer rounded-lg hover:bg-rose-500/10"
                      title="Excluir categoria de treino"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Tabela de Exercícios do Treino */}
              {cat.exercicios.length === 0 ? (
                <div className="bg-slate-950/50 border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-400">
                  <Dumbbell className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm font-orbitron">Nenhum exercício cadastrado no {cat.nome}.</p>
                  <button
                    onClick={() => {
                      setTreinoDestinoId(cat.id);
                      setModalNovoExercicio(true);
                    }}
                    className="mt-3 px-4 py-2 text-xs font-orbitron font-semibold text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg transition-all inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Exercício ao {cat.nome}
                  </button>
                </div>
              ) : (
                <>
                  {/* Mobile Exercise Cards */}
                  <div className="md:hidden space-y-2.5">
                    {cat.exercicios.map((ex, idx) => (
                      <div
                        key={ex.id}
                        className={`rounded-xl border p-3.5 space-y-3 transition-colors ${
                          ex.concluidoHoje ? 'bg-emerald-950/20 border-emerald-500/40' : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-mono font-bold text-slate-400">#{idx + 1}</span>
                              <span className="font-semibold text-sm text-white">{ex.nome}</span>
                              {ex.grupoMuscular && (
                                <span className="text-[10px] text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-1.5 py-0.5 rounded font-mono">
                                  {ex.grupoMuscular}
                                </span>
                              )}
                            </div>
                            {(ex.observacoes || ex.observacao) && (
                              <p className="text-[11px] text-slate-400 mt-1 italic flex items-center gap-1">
                                <Info className="w-3 h-3 text-amber-400/80 shrink-0" />
                                <span>{ex.observacoes || ex.observacao}</span>
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removerExercicio(ex.id)}
                            className="p-2 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer rounded-lg shrink-0"
                            title="Remover exercício"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="bg-slate-900 rounded-lg p-2 border border-slate-800">
                            <span className="text-[10px] text-slate-500 block uppercase">Séries</span>
                            <span className="font-orbitron font-bold text-slate-200">{ex.series || 3}</span>
                          </div>
                          <div className="bg-slate-900 rounded-lg p-2 border border-slate-800">
                            <span className="text-[10px] text-slate-500 block uppercase">Reps</span>
                            <span className="font-orbitron font-bold text-slate-200">{ex.repeticoes || 10}</span>
                          </div>
                          <button
                            onClick={() => {
                              setModalAjustarCarga(ex);
                              setNovaCargaInput(ex.carga_intensidade || (ex.carga ? `${ex.carga}kg` : ''));
                            }}
                            className="bg-amber-400/10 hover:bg-amber-400/20 rounded-lg p-2 border border-amber-400/30 text-amber-400 font-orbitron font-bold flex flex-col items-center justify-center cursor-pointer"
                          >
                            <span className="text-[10px] text-amber-300/80 block uppercase">Carga</span>
                            <span className="flex items-center gap-1">
                              {ex.carga_intensidade || (ex.carga ? `${ex.carga}kg` : '0kg')}
                              <Edit3 className="w-3 h-3 opacity-70" />
                            </span>
                          </button>
                        </div>

                        <button
                          onClick={() => alternarConcluidoExercicio(ex.id)}
                          className={`w-full min-h-[42px] px-3 py-2 text-xs font-orbitron font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                            ex.concluidoHoje
                              ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {ex.concluidoHoje ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <span>CONCLUÍDO</span>
                            </>
                          ) : (
                            <>
                              <span className="w-3.5 h-3.5 border border-slate-500 rounded-sm inline-block"></span>
                              <span>Marcar como Concluído</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-orbitron uppercase text-slate-400 tracking-wider">
                        <th className="pb-3 pl-2 w-10">Nº</th>
                        <th className="pb-3">Exercício</th>
                        <th className="pb-3 text-center w-20">Séries</th>
                        <th className="pb-3 text-center w-20">Reps</th>
                        <th className="pb-3 text-center w-28">Carga</th>
                        <th className="pb-3 text-center w-36">Status</th>
                        <th className="pb-3 pr-2 text-right w-16">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {cat.exercicios.map((ex, idx) => (
                        <tr
                          key={ex.id}
                          className={`transition-colors ${
                            ex.concluidoHoje ? 'bg-emerald-950/15' : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3.5 pl-2 font-mono text-xs text-slate-400 font-bold">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="font-semibold text-white flex items-center gap-2">
                              <span>{ex.nome}</span>
                              {ex.grupoMuscular && (
                                <span className="text-[10px] text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded font-mono">
                                  {ex.grupoMuscular}
                                </span>
                              )}
                            </div>
                            {(ex.observacoes || ex.observacao) && (
                              <div className="text-xs text-slate-400 mt-0.5 italic flex items-center gap-1">
                                <Info className="w-3 h-3 text-amber-400/80 flex-shrink-0" />
                                <span>{ex.observacoes || ex.observacao}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 text-center font-orbitron font-bold text-slate-200">
                            {ex.series || 3}
                          </td>
                          <td className="py-3.5 text-center font-orbitron font-bold text-slate-200">
                            {ex.repeticoes || 10}
                          </td>
                          <td className="py-3.5 text-center">
                            <button
                              onClick={() => {
                                setModalAjustarCarga(ex);
                                setNovaCargaInput(ex.carga_intensidade || (ex.carga ? `${ex.carga}kg` : ''));
                              }}
                              className="px-2.5 py-1 text-xs font-orbitron font-semibold text-amber-400 hover:text-amber-300 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 rounded-lg transition-all inline-flex items-center gap-1 cursor-pointer"
                              title="Clique para ajustar a carga"
                            >
                              <span>{ex.carga_intensidade || (ex.carga ? `${ex.carga}kg` : '0kg')}</span>
                              <Edit3 className="w-3 h-3 opacity-70" />
                            </button>
                          </td>
                          <td className="py-3.5 text-center">
                            <button
                              onClick={() => alternarConcluidoExercicio(ex.id)}
                              className={`px-3 py-1.5 text-xs font-orbitron font-bold rounded-lg border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                                ex.concluidoHoje
                                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 shadow-sm shadow-emerald-500/20'
                                  : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                              }`}
                            >
                              {ex.concluidoHoje ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>CONCLUÍDO</span>
                                </>
                              ) : (
                                <>
                                  <span className="w-3.5 h-3.5 border border-slate-500 rounded-sm inline-block"></span>
                                  <span>Pendente</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 pr-2 text-right">
                            <button
                              onClick={() => removerExercicio(ex.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer rounded-lg hover:bg-rose-500/10"
                              title="Remover exercício"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* RODAPÉ DE EXPORTAÇÃO E COMPATIBILIDADE COM O SCRIPT PYTHON */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <FileCode className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-orbitron font-bold text-white flex items-center gap-2">
              <span>INTEGRAÇÃO CLI & TERMINAL LINUX / PYTHON</span>
              <span className="text-[10px] text-cyan-400 bg-cyan-500/15 px-2 py-0.5 rounded font-mono">100% Compatível</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Exporte seus treinos para o formato <code>ficha_cacador.json</code> ou execute o script <code>ficha_cacador.py</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            onClick={handleBaixarJson}
            className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-orbitron font-semibold rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-amber-400" /> Exportar JSON
          </button>

          <a
            href={`${import.meta.env.BASE_URL}ficha_cacador.py`}
            download="ficha_cacador.py"
            className="flex-1 sm:flex-none px-4 py-2.5 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-orbitron font-bold rounded-xl border border-cyan-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-cyan-400" /> Baixar Script .PY
          </a>
        </div>
      </div>

      {/* MODAL: NOVO TREINO (Letra + Foco) */}
      {modalNovoTreino && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-orbitron font-bold text-white flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-amber-400" /> Criar Categoria de Treino
              </h3>
              <button
                onClick={() => setModalNovoTreino(false)}
                className="text-slate-400 hover:text-white cursor-pointer text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCriarTreino} className="space-y-4">
              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Letra do Treino (A, B, C, D, E...)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={novaLetra}
                  onChange={e => setNovaLetra(e.target.value.toUpperCase())}
                  placeholder="Ex: D"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white font-orbitron font-bold text-lg focus:border-amber-400 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Foco do Treino (Ex: Força, Resistência, Pernas & Agilidade)
                </label>
                <input
                  type="text"
                  value={novoFocoTreino}
                  onChange={e => setNovoFocoTreino(e.target.value)}
                  placeholder="Ex: Ombros & Trapézio"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:border-amber-400 outline-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoTreino(false)}
                  className="px-4 py-2.5 text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl shadow-lg shadow-amber-400/20 cursor-pointer"
                >
                  Criar Treino
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADICIONAR EXERCÍCIO */}
      {modalNovoExercicio && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 w-full max-w-lg max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-orbitron font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-amber-400" /> Adicionar Exercício
              </h3>
              <button
                onClick={() => setModalNovoExercicio(false)}
                className="text-slate-400 hover:text-white cursor-pointer text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAdicionarExercicio} className="space-y-4">
              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Treino Destino
                </label>
                <select
                  value={treinoDestinoId}
                  onChange={e => setTreinoDestinoId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:border-amber-400 outline-none cursor-pointer"
                >
                  {categoriasTreino.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.nome} ({cat.foco})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Nome do Exercício
                </label>
                <input
                  type="text"
                  value={nomeEx}
                  onChange={e => setNomeEx(e.target.value)}
                  placeholder="Ex: Supino Inclinado com Halteres"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:border-amber-400 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                    Séries
                  </label>
                  <input
                    type="text"
                    value={seriesEx}
                    onChange={e => setSeriesEx(e.target.value)}
                    placeholder="4"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm text-center focus:border-amber-400 outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                    Repetições
                  </label>
                  <input
                    type="text"
                    value={repsEx}
                    onChange={e => setRepsEx(e.target.value)}
                    placeholder="10"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm text-center focus:border-amber-400 outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                    Carga
                  </label>
                  <input
                    type="text"
                    value={cargaEx}
                    onChange={e => setCargaEx(e.target.value)}
                    placeholder="60kg"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm text-center focus:border-amber-400 outline-none font-bold text-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Observações (Opcional)
                </label>
                <input
                  type="text"
                  value={obsEx}
                  onChange={e => setObsEx(e.target.value)}
                  placeholder="Ex: Foco no pico de contração, descansar 60s"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:border-amber-400 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoExercicio(false)}
                  className="px-4 py-2.5 text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl shadow-lg shadow-amber-400/20 cursor-pointer"
                >
                  Adicionar à Ficha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AJUSTAR CARGA */}
      {modalAjustarCarga && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 w-full max-w-sm max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-orbitron font-bold text-white flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-amber-400" /> Ajustar Carga
              </h3>
              <button
                onClick={() => setModalAjustarCarga(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-1">Exercício:</p>
              <p className="text-sm font-bold text-white mb-3">{modalAjustarCarga.nome}</p>

              <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                Nova Carga / Intensidade
              </label>
              <input
                type="text"
                value={novaCargaInput}
                onChange={e => setNovaCargaInput(e.target.value)}
                placeholder="Ex: 70kg"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-amber-400 font-orbitron font-bold text-lg text-center focus:border-amber-400 outline-none"
                autoFocus
              />

              <div className="flex items-center justify-center gap-2 mt-3">
                {[-5, -2, +2, +5].map(diff => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => {
                      const numAtual = parseFloat(novaCargaInput.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
                      const novo = Math.max(0, numAtual + diff);
                      setNovaCargaInput(`${novo}kg`);
                    }}
                    className="px-2.5 py-1 text-xs font-mono font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg cursor-pointer"
                  >
                    {diff > 0 ? `+${diff}kg` : `${diff}kg`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalAjustarCarga(null)}
                className="px-4 py-2 text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSalvarCarga}
                className="px-5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl shadow-lg shadow-amber-400/20 cursor-pointer"
              >
                Salvar Carga
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR FOCO DO TREINO */}
      {modalEditarFoco && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 w-full max-w-sm max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-orbitron font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" /> Foco do {modalEditarFoco.nome}
              </h3>
              <button
                onClick={() => setModalEditarFoco(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                Novo Foco
              </label>
              <input
                type="text"
                value={novoFocoTexto}
                onChange={e => setNovoFocoTexto(e.target.value)}
                placeholder="Ex: Costas & Resistência"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:border-amber-400 outline-none"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalEditarFoco(null)}
                className="px-4 py-2 text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSalvarFoco}
                className="px-5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl cursor-pointer"
              >
                Atualizar Foco
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DADOS GERAIS DO CAÇADOR */}
      {modalDadosGerais && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 my-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-orbitron font-bold text-white flex items-center gap-2">
                <span>📋</span> Dados Gerais do Caçador
              </h3>
              <button
                onClick={() => setModalDadosGerais(false)}
                className="text-slate-400 hover:text-white cursor-pointer text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarDadosGerais} className="space-y-4">
              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Nome do Caçador
                </label>
                <input
                  type="text"
                  value={editNome}
                  onChange={e => setEditNome(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-sm focus:border-amber-400 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                    Idade
                  </label>
                  <input
                    type="text"
                    value={editIdade}
                    onChange={e => setEditIdade(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:border-amber-400 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                    Nível de Experiência
                  </label>
                  <select
                    value={editNivel}
                    onChange={e => setEditNivel(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:border-amber-400 outline-none cursor-pointer"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-orbitron uppercase text-slate-400 block mb-1">
                  Objetivo Principal
                </label>
                <textarea
                  value={editObjetivo}
                  onChange={e => setEditObjetivo(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-white text-sm focus:border-amber-400 outline-none"
                  placeholder="Ex: Superar os próprios limites e alcançar Rank S"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalDadosGerais(false)}
                  className="px-4 py-2.5 text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-500 text-slate-950 font-orbitron font-bold text-xs rounded-xl shadow-lg shadow-amber-400/20 cursor-pointer"
                >
                  Salvar Dados
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
