import React, { useState, useRef } from 'react';
import { useJogador } from '../context/JogadorContext';
import { ServicoSincronizacao } from '../services/sincronizacaoService';
import {
  RefreshCw,
  ArrowLeft,
  FileText,
  Globe,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Upload,
  Layers,
  FileCode,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const SincronizarView: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    urlFichaAcademia,
    ultimoTextoFicha,
    salvarUrlFicha,
    salvarTextoFicha,
    sincronizarComAcademia,
  } = useJogador();

  const [urlInput, setUrlInput] = useState(urlFichaAcademia);
  const [textInput, setTextInput] = useState(ultimoTextoFicha);
  const [carregando, setCarregando] = useState(false);
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const handleSincronizar = async (conteudoManual?: string, nomeArquivo?: string) => {
    setCarregando(true);
    setMensagemErro(null);
    setMensagemSucesso(null);

    const txtParaSincronizar = conteudoManual || textInput;

    if (urlInput.trim()) salvarUrlFicha(urlInput.trim());
    if (txtParaSincronizar.trim()) salvarTextoFicha(txtParaSincronizar.trim());

    const res = await ServicoSincronizacao.sincronizar({
      urlConfigurada: urlInput.trim() || undefined,
      textoFicha: txtParaSincronizar.trim() || undefined,
      conteudoArquivo: conteudoManual,
      extensaoArquivo: nomeArquivo?.split('.').pop()?.toLowerCase(),
    });

    setCarregando(false);

    if (res.sucesso) {
      sincronizarComAcademia(res.exercicios, res.categorias, res.dadosGerais);
      const catCount = res.categorias ? res.categorias.length : 1;
      setMensagemSucesso(
        `✅ Ficha do Caçador sincronizada com sucesso! ${res.exercicios.length} exercícios organizados em ${catCount} treinos via ${res.metodo}.`
      );
      setTimeout(() => {
        navigate('/treinos');
      }, 1300);
    } else {
      setMensagemErro(res.erro || 'Falha ao sincronizar ficha.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = evt => {
      const content = evt.target?.result as string;
      if (content) {
        setTextInput(content);
        handleSincronizar(content, file.name);
      }
    };
    reader.readAsText(file);
  };

  const carregarExemploCategorizado = () => {
    setTextInput(
      'Treino A - Foco: Força & Peitoral\n' +
      'Supino Reto com Barra 4x10 60kg - Foco na contração máxima\n' +
      'Desenvolvimento Militar 3x12 35kg - Tronco firme\n\n' +
      'Treino B - Foco: Costas & Resistência\n' +
      'Levantamento Terra 3x5 100kg - Progressão segura de carga\n' +
      'Puxada Frontal 4x10 55kg - Esmagar dorsais na descida\n\n' +
      'Treino C - Foco: Pernas & Agilidade\n' +
      'Agachamento Livre 4x8 80kg - Coluna ereta e core ativado\n' +
      'Leg Press 45 4x12 160kg'
    );
  };

  const carregarExemploJson = () => {
    setTextInput(
      JSON.stringify(
        {
          dados_gerais: {
            nome: 'Caçador Shadow',
            idade: '25',
            nivel: 'iniciante',
            objetivo: 'Superar os próprios limites e alcançar Rank S',
            data_inicio: '10/09/2026',
          },
          treinos: {
            'Treino A': {
              foco: 'Força & Peitoral',
              exercicios: [
                {
                  nome: 'Supino Reto com Barra',
                  series: '4',
                  repeticoes: '10',
                  carga_intensidade: '65kg',
                  concluido: false,
                  observacoes: 'Cadência 3-1-1',
                },
                {
                  nome: 'Desenvolvimento Militar',
                  series: '3',
                  repeticoes: '12',
                  carga_intensidade: '40kg',
                  concluido: false,
                  observacoes: 'Tronco firme',
                },
              ],
            },
            'Treino B': {
              foco: 'Costas & Bíceps',
              exercicios: [
                {
                  nome: 'Levantamento Terra',
                  series: '3',
                  repeticoes: '5',
                  carga_intensidade: '110kg',
                  concluido: false,
                  observacoes: 'Pegada mista',
                },
              ],
            },
          },
        },
        null,
        2
      )
    );
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 max-w-3xl mx-auto">
      {/* Barra Superior */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => navigate('/treinos')}
          className="flex items-center gap-2 min-h-[40px] text-slate-400 hover:text-white text-xs sm:text-sm font-orbitron cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar aos Treinos
        </button>
        <span className="text-[11px] sm:text-xs font-orbitron text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
          PROTOCOLO DE SINCRONIZAÇÃO
        </span>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-8 shadow-xl space-y-5 sm:space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-orbitron font-extrabold text-white">Sincronizar Ficha de Atividades</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Importe sua rotina estruturada por categorias (<strong>Treino A, B, C...</strong>) com foco e exercícios, ou sincronize com o arquivo <code>ficha_cacador.json</code>.
          </p>
        </div>

        {mensagemErro && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-xl flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{mensagemErro}</span>
          </div>
        )}

        {mensagemSucesso && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl flex items-center gap-3 text-sm">
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
            <span>{mensagemSucesso}</span>
          </div>
        )}

        {/* Upload Rápido de Arquivo */}
        <div className="bg-slate-950/60 border border-dashed border-slate-700 rounded-xl p-5 text-center">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".json,.txt,.csv"
            className="hidden"
          />
          <Upload className="w-6 h-6 text-amber-400 mx-auto mb-2" />
          <p className="text-xs font-orbitron text-white font-semibold">
            Importar arquivo <code>ficha_cacador.json</code> ou planilha
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Compatível com o arquivo JSON gerado pelo script Python no terminal Linux.
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 px-4 py-2.5 min-h-[42px] bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-orbitron font-semibold border border-slate-700 transition-all cursor-pointer"
          >
            Escolher Arquivo do Computador
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-xs font-orbitron text-slate-300 block mb-1.5 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-amber-400" /> URL do Portal / API da Academia (Opcional)
            </label>
            <input
              type="url"
              value={urlInput}
              onChange={e => setUrlInput(e.target.value)}
              placeholder="https://academia.exemplo.com/api/ficha"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-400 text-sm"
            />
          </div>

          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-orbitron text-slate-300 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-400" /> Texto Estruturado ou JSON da Ficha
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={carregarExemploCategorizado}
                  className="text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <Layers className="w-3.5 h-3.5" /> Exemplo Treino A/B/C
                </button>
                <span className="text-slate-600">|</span>
                <button
                  type="button"
                  onClick={carregarExemploJson}
                  className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 cursor-pointer min-h-[32px]"
                >
                  <FileCode className="w-3.5 h-3.5" /> Exemplo JSON
                </button>
              </div>
            </div>
            <textarea
              rows={8}
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              placeholder="Treino A - Foco: Força&#10;Supino Reto 4x10 60kg&#10;&#10;Treino B - Foco: Resistência&#10;Levantamento Terra 3x5 100kg..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 sm:p-4 text-white font-mono text-xs sm:text-sm focus:outline-none focus:border-cyan-400 leading-relaxed"
            />
          </div>
        </div>

        <button
          onClick={() => handleSincronizar()}
          disabled={carregando}
          className="w-full py-3.5 sm:py-4 min-h-[48px] bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-orbitron font-extrabold rounded-xl shadow-lg shadow-amber-400/20 flex items-center justify-center gap-2 transition-all cursor-pointer text-sm sm:text-base"
        >
          {carregando ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" /> PROCESSANDO CATEGORIAS E EXERCÍCIOS...
            </>
          ) : (
            <>
              <RefreshCw className="w-5 h-5" /> EXECUTAR SINCRONIZAÇÃO
            </>
          )}
        </button>

        <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl space-y-2 text-xs text-slate-400">
          <span className="font-orbitron font-bold text-slate-300 block mb-1">
            REGRAS DE ESTRUTURA DO CAÇADOR:
          </span>
          <p>
            📁 <strong>Categorias Automáticas:</strong> Linhas como <code>Treino A - Foco: Peito</code> agrupam os exercícios seguintes automaticamente.
          </p>
          <p>
            ✍️ <strong>Cargas e Reps:</strong> Reconhece formatos como <code>Supino Reto 4x10 60kg</code> ou <code>4 10 60</code>.
          </p>
          <p>
            💾 <strong>Integração Python:</strong> Compatibilidade bidirecional com o arquivo <code>ficha_cacador.json</code>.
          </p>
        </div>
      </div>
    </div>
  );
};
