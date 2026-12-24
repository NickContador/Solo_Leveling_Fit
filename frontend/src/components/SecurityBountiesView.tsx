import React, { useState } from 'react';
import { useJogador } from '../context/JogadorContext';
import { SECURITY_CHALLENGES } from '../data/mockData';
import { ShieldAlert, Terminal, CheckCircle2, Award, Lightbulb, Lock, Unlock } from 'lucide-react';
import { SecurityChallenge } from '../types';

export const SecurityBountiesView: React.FC = () => {
  const { desafiosResolvidos, resolverDesafioSeguranca } = useJogador();
  const [desafioSelecionado, setDesafioSelecionado] = useState<SecurityChallenge | null>(SECURITY_CHALLENGES[0]);
  const [respostaUsuario, setRespostaUsuario] = useState('');
  const [mensagemResultado, setMensagemResultado] = useState<{ texto: string; sucesso: boolean } | null>(null);
  const [mostrarDica, setMostrarDica] = useState(false);

  const handleSubmeterResposta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desafioSelecionado) return;

    const correto =
      respostaUsuario.trim().toLowerCase() === desafioSelecionado.respostaCorreta.trim().toLowerCase();

    if (correto) {
      resolverDesafioSeguranca(desafioSelecionado.id, desafioSelecionado.xpReconmpensa);
      setMensagemResultado({
        texto: `🎉 Desafio resolvido com sucesso! +${desafioSelecionado.xpReconmpensa} XP & +1 Hacking Stat!`,
        sucesso: true,
      });
      setRespostaUsuario('');
    } else {
      setMensagemResultado({
        texto: '❌ Resposta incorreta ou vulnerabilidade não mitigada. Tente novamente ou analise a dica.',
        sucesso: false,
      });
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-orbitron tracking-widest uppercase mb-1">
            <ShieldAlert className="w-4 h-4" /> CYBER SECURITY & PENTEST BOUNTIES
          </div>
          <h1 className="text-xl sm:text-3xl font-orbitron font-extrabold text-white">
            CENTRAL DE SEGURANÇA DO CAÇADOR
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            Resolva desafios de hacking ético, criptografia, blindagem e análise de código para ganhar bônus de XP e elevar sua estatística de Hacking.
          </p>
        </div>
        <div className="w-full md:w-auto bg-cyan-500/10 border border-cyan-500/30 px-4 py-3 rounded-xl flex items-center gap-3 shrink-0">
          <Award className="w-6 h-6 text-cyan-400" />
          <div>
            <span className="text-xs text-slate-400 block font-orbitron">Desafios Concluídos</span>
            <span className="text-lg font-bold font-orbitron text-cyan-400">
              {desafiosResolvidos.length} / {SECURITY_CHALLENGES.length}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Challenges List */}
        <div className="md:col-span-1 space-y-3">
          <h3 className="text-xs font-orbitron text-slate-400 tracking-wider uppercase mb-2">
            Missões de Segurança Disponíveis
          </h3>
          {SECURITY_CHALLENGES.map(desafio => {
            const resolvido = desafiosResolvidos.includes(desafio.id);
            const selecionado = desafioSelecionado?.id === desafio.id;

            return (
              <button
                type="button"
                key={desafio.id}
                onClick={() => {
                  setDesafioSelecionado(desafio);
                  setMensagemResultado(null);
                  setMostrarDica(false);
                  setRespostaUsuario('');
                }}
                aria-pressed={selecionado}
                className={`min-h-[44px] w-full text-left p-4 rounded-xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                  selecionado
                    ? 'bg-slate-800 border-cyan-500 shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {resolvido ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Lock className="w-4 h-4 text-amber-400" />
                    )}
                    <span className="text-xs font-orbitron text-slate-400 uppercase">{desafio.categoria}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white font-orbitron">{desafio.titulo}</h4>
                  <span className="text-xs font-mono text-cyan-400">+{desafio.xpReconmpensa} XP</span>
                </div>
                {resolvido && (
                  <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-orbitron px-2 py-0.5 rounded border border-emerald-500/30">
                    RESOLVIDO
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Challenge Detail & Execution Terminal */}
        <div className="md:col-span-2 min-w-0">
          {desafioSelecionado ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-orbitron text-cyan-400 uppercase tracking-wider">
                    {desafioSelecionado.categoria} • {desafioSelecionado.dificuldade}
                  </span>
                  <h2 className="text-lg sm:text-2xl font-orbitron font-extrabold text-white mt-1">
                    {desafioSelecionado.titulo}
                  </h2>
                </div>
                {desafiosResolvidos.includes(desafioSelecionado.id) && (
                  <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl text-emerald-400 text-xs font-orbitron">
                    <Unlock className="w-4 h-4" /> RESOLVIDO
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-slate-300 text-sm leading-relaxed">{desafioSelecionado.descricao}</p>
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl font-mono text-sm text-cyan-300 overflow-x-auto break-words whitespace-pre-wrap">
                  <span className="text-slate-500 block text-xs mb-1">ENUNCIADO DO PROBLEMA:</span>
                  {desafioSelecionado.enunciado}
                </div>
              </div>

              {mensagemResultado && (
                <div
                  className={`p-4 rounded-xl text-sm border flex items-center gap-3 ${
                    mensagemResultado.sucesso
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  }`}
                >
                  <span>{mensagemResultado.texto}</span>
                </div>
              )}

              {/* Options or Text Input */}
              {!desafiosResolvidos.includes(desafioSelecionado.id) && (
                <form onSubmit={handleSubmeterResposta} className="space-y-4">
                  {desafioSelecionado.opcoes ? (
                    <div className="space-y-2">
                      <label className="text-xs font-orbitron text-slate-400 block">Selecione a resposta correta:</label>
                      {desafioSelecionado.opcoes.map((opcao, i) => (
                        <label
                          key={i}
                          className={`flex items-center gap-3 p-3 min-h-[44px] rounded-xl border cursor-pointer transition-all ${
                            respostaUsuario === opcao
                              ? 'bg-cyan-500/15 border-cyan-500 text-white'
                              : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="opcaoDesafio"
                            value={opcao}
                            checked={respostaUsuario === opcao}
                            onChange={() => setRespostaUsuario(opcao)}
                            className="text-cyan-500 focus:ring-0 bg-slate-900 border-slate-700 shrink-0"
                          />
                          <span className="text-xs sm:text-sm font-medium">{opcao}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-orbitron text-slate-400 block mb-1">Insira a resposta ou exploit:</label>
                      <input
                        type="text"
                        value={respostaUsuario}
                        onChange={e => setRespostaUsuario(e.target.value)}
                        placeholder="Digite sua resposta..."
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setMostrarDica(!mostrarDica)}
                      className="min-h-[40px] text-xs text-amber-400 hover:text-amber-300 flex items-center justify-center sm:justify-start gap-1 cursor-pointer"
                    >
                      <Lightbulb className="w-4 h-4" /> {mostrarDica ? 'Esconder Dica' : 'Exibir Dica de Especialista'}
                    </button>

                    <button
                      type="submit"
                      className="w-full sm:w-auto min-h-[44px] px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-slate-950 font-orbitron font-extrabold rounded-xl shadow-lg shadow-cyan-500/20 transition-all cursor-pointer text-sm"
                    >
                      SUBMETER RESPOSTA
                    </button>
                  </div>
                </form>
              )}

              {mostrarDica && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl text-amber-300 text-xs font-mono leading-relaxed">
                  <span className="font-bold block mb-1 font-orbitron">💡 DICA DO HACKER EXPERT:</span>
                  {desafioSelecionado.dica}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <Terminal className="w-12 h-12 mx-auto mb-4 text-slate-600 animate-pulse" />
              <p>Selecione um desafio de segurança à esquerda para iniciar a simulação.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
