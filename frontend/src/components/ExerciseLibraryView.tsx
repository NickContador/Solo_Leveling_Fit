import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import {
  Search,
  Filter,
  Dumbbell,
  BookOpen,
  Award,
  ChevronRight,
  Info,
  Shield,
  Wind,
  Plus,
  X,
  Layers,
  Sparkles,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { ExercicioCatalogo } from '../types';
import { useNavigate } from 'react-router-dom';

export const ExerciseLibraryView: React.FC = () => {
  const navigate = useNavigate();
  const {
    catalogoExercicios,
    recordesPessoais,
    adicionarExercicioCatalogo,
    removerExercicioCatalogo,
  } = useJogador();

  const [busca, setBusca] = useState('');
  const [grupoSelecionado, setGrupoSelecionado] = useState('Todos');
  const [equipamentoSelecionado, setEquipamentoSelecionado] = useState('Todos');
  const [exercicioModal, setExercicioModal] = useState<ExercicioCatalogo | null>(null);

  // Modal: Create Custom Exercise
  const [modalNovoExercicio, setModalNovoExercicio] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novoGrupo, setNovoGrupo] = useState<ExercicioCatalogo['grupoMuscular']>('Peito');
  const [novoEquipamento, setNovoEquipamento] = useState<ExercicioCatalogo['equipamento']>('Halteres');
  const [novaDificuldade, setNovaDificuldade] = useState<ExercicioCatalogo['dificuldade']>('Intermediário');
  const [novoMusculoSec, setNovoMusculoSec] = useState('');
  const [novoDescanso, setNovoDescanso] = useState(90);
  const [novaDica, setNovaDica] = useState('');
  const [novasInstrucoes, setNovasInstrucoes] = useState('');

  const gruposMusculares = [
    'Todos',
    'Peito',
    'Costas',
    'Pernas',
    'Ombros',
    'Bíceps',
    'Tríceps',
    'Abdômen',
    'Panturrilha',
    'Glúteos',
    'Cardio',
  ];

  const equipamentos = [
    'Todos',
    'Barra',
    'Halteres',
    'Máquina',
    'Polia/Cabo',
    'Peso Corporal',
  ];

  const exerciciosFiltrados = catalogoExercicios.filter(ex => {
    const textoBate = ex.nome.toLowerCase().includes(busca.toLowerCase()) ||
      ex.grupoMuscular.toLowerCase().includes(busca.toLowerCase()) ||
      (ex.musculoSecundario && ex.musculoSecundario.toLowerCase().includes(busca.toLowerCase()));

    const grupoBate = grupoSelecionado === 'Todos' || ex.grupoMuscular === grupoSelecionado;
    const equipBate = equipamentoSelecionado === 'Todos' || ex.equipamento === equipamentoSelecionado;

    return textoBate && grupoBate && equipBate;
  });

  const equipamentosDisponiveis: ExercicioCatalogo['equipamento'][] = [
    'Barra',
    'Halteres',
    'Máquina',
    'Polia/Cabo',
    'Peso Corporal',
    'Smith',
    'Kettlebell',
  ];

  const gruposCriacao: ExercicioCatalogo['grupoMuscular'][] = [
    'Peito',
    'Costas',
    'Pernas',
    'Ombros',
    'Bíceps',
    'Tríceps',
    'Abdômen',
    'Panturrilha',
    'Trapézio',
    'Glúteos',
    'Cardio',
  ];

  const handleCriarExercicio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim()) return;

    const instrucoesLista = novasInstrucoes
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    adicionarExercicioCatalogo({
      nome: novoNome.trim(),
      grupoMuscular: novoGrupo,
      equipamento: novoEquipamento,
      dificuldade: novaDificuldade,
      musculoSecundario: novoMusculoSec.trim() || undefined,
      descansoPadraoSegundos: Math.max(15, Math.min(600, Number(novoDescanso) || 90)),
      respiracao: 'Inspire na fase excêntrica (descida) e expire ao vencer a resistência.',
      dicaSeguranca: novaDica.trim() || 'Mantenha o core estabilizado e execute com amplitude controlada.',
      instrucoes:
        instrucoesLista.length > 0
          ? instrucoesLista
          : ['Ajuste a postura e a carga antes de iniciar.', 'Controle a fase excêntrica e evite impulsos.'],
    });

    setModalNovoExercicio(false);
    setNovoNome('');
    setNovoMusculoSec('');
    setNovaDica('');
    setNovasInstrucoes('');
    setNovoDescanso(90);
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" /> Catálogo Anatômico & Biomecânico
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white">
            Biblioteca de Exercícios Solo Legends
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Mais de 60 exercícios com padrões motores detalhados, respiração correta e prevenção de lesões.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2 rounded-xl">
            <span>{catalogoExercicios.length} Exercícios Cadastrados</span>
          </div>
          <button
            onClick={() => setModalNovoExercicio(true)}
            className="flex-1 sm:flex-none justify-center flex items-center gap-1.5 px-4 py-2 min-h-[42px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-transform active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Novo Exercício
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome do exercício ou músculo..."
              value={busca}
              onChange={e => setBusca(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-4 h-4 text-slate-400 hidden sm:inline" />
            <select
              value={equipamentoSelecionado}
              onChange={e => setEquipamentoSelecionado(e.target.value)}
              className="w-full sm:w-44 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="Todos">Equipamento: Todos</option>
              {equipamentos.filter(e => e !== 'Todos').map(eq => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Muscle group chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {gruposMusculares.map(grupo => (
            <button
              key={grupo}
              onClick={() => setGrupoSelecionado(grupo)}
              className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors ${
                grupoSelecionado === grupo
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {grupo}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Exercises */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {exerciciosFiltrados.map(ex => {
          const pr = recordesPessoais[ex.id];

          return (
            <div
              key={ex.id}
              onClick={() => setExercicioModal(ex)}
              className="bg-slate-900/90 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 sm:p-5 shadow-xl transition-all hover:scale-[1.01] cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {ex.grupoMuscular}
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {ex.equipamento}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  {ex.nome}
                </h3>

                {ex.musculoSecundario && (
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                    Secundários: {ex.musculoSecundario}
                  </p>
                )}
              </div>

              {/* Footer row */}
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                {pr ? (
                  <div className="flex items-center gap-1.5 text-amber-400 font-mono font-bold">
                    <Award className="w-3.5 h-3.5" />
                    <span>PR: {pr.cargaMaxKg}kg &times; {pr.repeticoes}</span>
                  </div>
                ) : (
                  <span className="text-slate-500 text-[11px]">Sem PR registrado</span>
                )}

                <span className="text-slate-400 group-hover:text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                  Ver Detalhes <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal: Exercise Detail */}
      {exercicioModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-slate-800 flex items-start justify-between gap-2 bg-gradient-to-r from-slate-900 to-slate-950">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {exercicioModal.grupoMuscular}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
                    {exercicioModal.equipamento}
                  </span>
                  <span className="text-xs text-slate-400">&bull; {exercicioModal.dificuldade}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {exercicioModal.nome}
                </h2>
              </div>

              <button
                onClick={() => setExercicioModal(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6">
              {/* Step by step execution */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-400" /> Passo a Passo de Execução
                </h4>
                <ol className="space-y-2.5 text-sm text-slate-200">
                  {exercicioModal.instrucoes.map((instrucao, i) => (
                    <li key={i} className="flex items-start gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{instrucao}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Breathing & Safety Tips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400 mb-1.5">
                    <Wind className="w-4 h-4" /> Padrão de Respiração
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {exercicioModal.respiracao}
                  </p>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-1.5">
                    <Shield className="w-4 h-4" /> Dica de Segurança Articular
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {exercicioModal.dicaSeguranca}
                  </p>
                </div>
              </div>

              {/* Secondary recruitment */}
              {exercicioModal.musculoSecundario && (
                <div className="text-xs text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <strong className="text-slate-200">Músculos Estabilizadores e Secundários:</strong> {exercicioModal.musculoSecundario}
                </div>
              )}

              {/* PR for this exercise */}
              {recordesPessoais[exercicioModal.id] && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 sm:p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs text-amber-300 font-bold block">Seu Recorde Pessoal (PR)</span>
                      <span className="font-mono text-base font-bold text-white">
                        {recordesPessoais[exercicioModal.id].cargaMaxKg}kg &times; {recordesPessoais[exercicioModal.id].repeticoes} reps
                      </span>
                    </div>
                  </div>

                  <span className="text-xs text-slate-400 font-mono">
                    1RM Estimado: ~{recordesPessoais[exercicioModal.id].estimativa1RM}kg
                  </span>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => {
                  setExercicioModal(null);
                  navigate('/calculadora-1rm');
                }}
                className="flex items-center gap-2 text-xs font-bold text-emerald-400 hover:text-emerald-300"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir Calculadora de 1RM com este Exercício
              </button>

              <div className="flex items-center gap-2">
                {exercicioModal.id.startsWith('ex_custom_') && (
                  <button
                    onClick={() => {
                      removerExercicioCatalogo(exercicioModal.id);
                      setExercicioModal(null);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs font-bold rounded-xl transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Excluir Personalizado
                  </button>
                )}

                <button
                  onClick={() => setExercicioModal(null)}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Custom Exercise */}
      {modalNovoExercicio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-lg max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Dumbbell className="w-5 h-5 text-emerald-400" />
                  Novo Exercício Personalizado
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Disponível imediatamente em rotinas e sessões de treino.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoExercicio(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCriarExercicio} className="p-4 sm:p-5 overflow-y-auto space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Nome do Exercício *</label>
                <input
                  type="text"
                  required
                  value={novoNome}
                  onChange={e => setNovoNome(e.target.value)}
                  placeholder="Ex.: Remada Cavalinho na Máquina"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Grupo Muscular</label>
                  <select
                    value={novoGrupo}
                    onChange={e => setNovoGrupo(e.target.value as ExercicioCatalogo['grupoMuscular'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {gruposCriacao.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Equipamento</label>
                  <select
                    value={novoEquipamento}
                    onChange={e => setNovoEquipamento(e.target.value as ExercicioCatalogo['equipamento'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {equipamentosDisponiveis.map(eq => (
                      <option key={eq} value={eq}>{eq}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Dificuldade</label>
                  <select
                    value={novaDificuldade}
                    onChange={e => setNovaDificuldade(e.target.value as ExercicioCatalogo['dificuldade'])}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Iniciante">Iniciante</option>
                    <option value="Intermediário">Intermediário</option>
                    <option value="Avançado">Avançado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Descanso Padrão (seg)</label>
                  <input
                    type="number"
                    min="15"
                    max="600"
                    value={novoDescanso}
                    onChange={e => setNovoDescanso(parseInt(e.target.value, 10) || 90)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Músculos Secundários (opcional)</label>
                <input
                  type="text"
                  value={novoMusculoSec}
                  onChange={e => setNovoMusculoSec(e.target.value)}
                  placeholder="Ex.: Bíceps, Romboides, Core"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Instruções (uma por linha, opcional)</label>
                <textarea
                  rows={3}
                  value={novasInstrucoes}
                  onChange={e => setNovasInstrucoes(e.target.value)}
                  placeholder="Ajuste o apoio do peito&#10;Puxe os cotovelos para trás contraindo as escápulas"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Dica de Segurança (opcional)</label>
                <input
                  type="text"
                  value={novaDica}
                  onChange={e => setNovaDica(e.target.value)}
                  placeholder="Ex.: Evite arredondar a lombar durante a puxada."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalNovoExercicio(false)}
                  className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl shadow-lg shadow-emerald-500/20 transition-transform active:scale-95"
                >
                  Salvar Exercício
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
