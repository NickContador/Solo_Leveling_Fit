import { Exercicio, CategoriaTreino, DadosGeraisCacador } from '../types';

export interface ResultadoSincronizacao {
  exercicios: Exercicio[];
  categorias?: CategoriaTreino[];
  dadosGerais?: DadosGeraisCacador;
  metodo: string;
  erro?: string;
  sucesso: boolean;
}

export class ServicoSincronizacao {
  static parseTextoCategorizado(conteudo: string): { categorias: CategoriaTreino[]; exercicios: Exercicio[] } {
    const linhas = conteudo.split('\n');
    const categoriasMap = new Map<string, CategoriaTreino>();
    const todosExercicios: Exercicio[] = [];

    // Treino padrão caso comece sem cabeçalho explícito
    let categoriaAtualNome = 'Treino A';
    let categoriaAtualLetra = 'A';
    let categoriaAtualFoco = 'Geral / Força';

    const getOrCreateCategoria = (nome: string, foco: string) => {
      const matchLetra = nome.match(/Treino\s+([A-Z0-9]+)/i);
      const letra = matchLetra ? matchLetra[1].toUpperCase() : 'A';
      const id = `treino_${letra.toLowerCase()}`;

      if (!categoriasMap.has(id)) {
        categoriasMap.set(id, {
          id,
          letra,
          nome: `Treino ${letra}`,
          foco: foco || `Foco Treino ${letra}`,
          exercicios: [],
        });
      } else if (foco && categoriasMap.get(id)!.foco.startsWith('Foco Treino')) {
        categoriasMap.get(id)!.foco = foco;
      }
      return categoriasMap.get(id)!;
    };

    for (const linha of linhas) {
      const trimmed = linha.trim();
      if (!trimmed) continue;

      // Detecta cabeçalhos de treino:
      // Ex: "Treino A", "Treino A - Foco: Peito", "Treino B: Costas", "[Treino C]", "📁 Treino A"
      const matchCabecalho = trimmed.match(/^(?:📁\s*|\[)?Treino\s+([A-Z0-9]+)(?:\])?(?:\s*[-:–—]\s*(?:Foco:?\s*)?(.*))?$/i);
      if (matchCabecalho) {
        categoriaAtualLetra = matchCabecalho[1].toUpperCase();
        categoriaAtualNome = `Treino ${categoriaAtualLetra}`;
        categoriaAtualFoco = matchCabecalho[2] ? matchCabecalho[2].trim() : `Foco Treino ${categoriaAtualLetra}`;
        getOrCreateCategoria(categoriaAtualNome, categoriaAtualFoco);
        continue;
      }

      // Linha de foco avulsa: "Foco: Hipertrofia"
      const matchFoco = trimmed.match(/^Foco:\s*(.+)$/i);
      if (matchFoco && categoriaAtualLetra) {
        categoriaAtualFoco = matchFoco[1].trim();
        getOrCreateCategoria(categoriaAtualNome, categoriaAtualFoco);
        continue;
      }

      // Linhas que são apenas títulos ou separadores
      if (trimmed.startsWith('=') || trimmed.startsWith('-') || trimmed.toLowerCase().includes('exercício') || trimmed.toLowerCase().includes('ficha de atividades')) {
        continue;
      }

      // Regex matching: Ex: "Supino Reto 4 x 10 60kg" or "Agachamento 4x12 80.5" or "1 Supino 4 10 60kg"
      const reg = /^(?:\d+[\s.-]+)?(.+?)\s+(\d+)\s*[x×\s]\s*(\d+)(?:\s+([\d.,]+)\s*kg?)?(?:\s+[-–]\s*(.+))?$/i;
      const m = trimmed.match(reg);

      const catAtual = getOrCreateCategoria(categoriaAtualNome, categoriaAtualFoco);

      if (m) {
        const nome = m[1].trim();
        const series = parseInt(m[2], 10);
        const repeticoes = parseInt(m[3], 10);
        const cargaStr = m[4];
        const carga = cargaStr ? parseFloat(cargaStr.replace(',', '.')) : undefined;
        const obs = m[5] ? m[5].trim() : undefined;

        const ex: Exercicio = {
          id: `parse_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          nome,
          series,
          repeticoes,
          carga,
          carga_intensidade: carga ? `${carga}kg` : undefined,
          observacao: obs,
          observacoes: obs,
          origem: 'academia',
          idOrigemAcademia: nome.toLowerCase(),
          concluidoHoje: false,
          treinoNome: catAtual.nome,
        };

        catAtual.exercicios.push(ex);
        todosExercicios.push(ex);
      } else {
        // Linha simples de exercício
        const ex: Exercicio = {
          id: `parse_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          nome: trimmed,
          origem: 'academia',
          idOrigemAcademia: trimmed.toLowerCase(),
          concluidoHoje: false,
          treinoNome: catAtual.nome,
        };
        catAtual.exercicios.push(ex);
        todosExercicios.push(ex);
      }
    }

    // Se nenhuma categoria foi adicionada mas temos treinos
    if (categoriasMap.size === 0 && todosExercicios.length > 0) {
      categoriasMap.set('treino_a', {
        id: 'treino_a',
        letra: 'A',
        nome: 'Treino A',
        foco: 'Geral',
        exercicios: todosExercicios,
      });
    }

    return {
      categorias: Array.from(categoriasMap.values()),
      exercicios: todosExercicios,
    };
  }

  static parseTexto(conteudo: string): Exercicio[] {
    return this.parseTextoCategorizado(conteudo).exercicios;
  }

  static parseJson(conteudo: string): { exercicios: Exercicio[]; categorias?: CategoriaTreino[]; dadosGerais?: DadosGeraisCacador } {
    try {
      const dados = JSON.parse(conteudo);

      // 1. Detectar formato oficial da ficha_cacador.json
      if (dados.treinos && typeof dados.treinos === 'object') {
        const categorias: CategoriaTreino[] = [];
        const exercicios: Exercicio[] = [];

        for (const [treinoChave, treinoVal] of Object.entries(dados.treinos) as [string, any][]) {
          const matchLetra = treinoChave.match(/Treino\s+([A-Z0-9]+)/i);
          const letra = matchLetra ? matchLetra[1].toUpperCase() : treinoChave.charAt(0).toUpperCase();
          const id = `treino_${letra.toLowerCase()}`;
          const foco = treinoVal?.foco || `Foco ${treinoChave}`;

          const exerciciosTreino: Exercicio[] = (treinoVal?.exercicios || []).map((exItem: any, idx: number) => {
            const cargaVal = typeof exItem.carga === 'number' ? exItem.carga : parseFloat(exItem.carga_intensidade || exItem.carga || '0');
            const ex: Exercicio = {
              id: `json_cat_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`,
              nome: exItem.nome || 'Exercício',
              series: exItem.series || 3,
              repeticoes: exItem.repeticoes || 10,
              carga: isNaN(cargaVal) ? undefined : cargaVal,
              carga_intensidade: exItem.carga_intensidade || (cargaVal ? `${cargaVal}kg` : undefined),
              observacao: exItem.observacoes || exItem.observacao || '',
              observacoes: exItem.observacoes || exItem.observacao || '',
              origem: 'academia',
              idOrigemAcademia: exItem.nome ? exItem.nome.toLowerCase() : `item_${idx}`,
              concluidoHoje: Boolean(exItem.concluido),
              treinoNome: treinoChave,
            };
            return ex;
          });

          categorias.push({
            id,
            letra,
            nome: treinoChave.startsWith('Treino') ? treinoChave : `Treino ${treinoChave}`,
            foco,
            exercicios: exerciciosTreino,
          });

          exercicios.push(...exerciciosTreino);
        }

        let dadosGerais: DadosGeraisCacador | undefined = undefined;
        if (dados.dados_gerais) {
          dadosGerais = {
            nome: dados.dados_gerais.nome || 'Caçador Shadow',
            idade: String(dados.dados_gerais.idade || '25'),
            nivel: (dados.dados_gerais.nivel || 'iniciante').toLowerCase(),
            objetivo: dados.dados_gerais.objetivo || '',
            data_inicio: dados.dados_gerais.data_inicio || new Date().toLocaleDateString('pt-BR'),
          };
        }

        return { exercicios, categorias, dadosGerais };
      }

      // 2. Formato de array simples
      const lista = Array.isArray(dados) ? dados : (dados.exercicios || dados.itens || []);
      const exerciciosSimples = lista.map((item: any, idx: number) => ({
        id: `json_${Date.now()}_${idx}`,
        nome: item.nome || item.exercicio || 'Exercício Sem Nome',
        grupoMuscular: item.grupo || item.musculo || item.grupoMuscular,
        series: typeof item.series === 'number' ? item.series : parseInt(item.series, 10) || undefined,
        repeticoes: typeof item.repeticoes === 'number' ? item.repeticoes : parseInt(item.repeticoes, 10) || undefined,
        carga: (typeof item.carga === 'number' ? item.carga : parseFloat(item.carga)) || (typeof item.peso === 'number' ? item.peso : parseFloat(item.peso)) || undefined,
        observacao: item.observacao || item.observacoes,
        observacoes: item.observacao || item.observacoes,
        origem: 'academia' as const,
        idOrigemAcademia: item.id || (item.nome ? item.nome.toLowerCase() : `item_${idx}`),
        concluidoHoje: Boolean(item.concluido || item.concluidoHoje),
      }));

      return { exercicios: exerciciosSimples };
    } catch {
      return { exercicios: [] };
    }
  }

  static parseCsv(conteudo: string): Exercicio[] {
    const linhas = conteudo.split('\n').map(l => l.split(';').map(c => c.trim()));
    if (linhas.length < 2) return [];

    const cab = linhas[0].map(c => c.toLowerCase());
    const idxNome = cab.findIndex(c => c.includes('nome') || c.includes('exercicio'));
    const idxSer = cab.findIndex(c => c.includes('serie'));
    const idxRep = cab.findIndex(c => c.includes('repeticao') || c.includes('rep'));
    const idxCarga = cab.findIndex(c => c.includes('carga') || c.includes('peso'));

    const lista: Exercicio[] = [];
    for (let i = 1; i < linhas.length; i++) {
      const l = linhas[i];
      if (l.every(c => !c)) continue;

      const nome = idxNome >= 0 && l[idxNome] ? l[idxNome] : l[0];
      const series = idxSer >= 0 && l[idxSer] ? parseInt(l[idxSer], 10) : undefined;
      const repeticoes = idxRep >= 0 && l[idxRep] ? parseInt(l[idxRep], 10) : undefined;
      const carga = idxCarga >= 0 && l[idxCarga] ? parseFloat(l[idxCarga].replace(',', '.')) : undefined;

      if (nome) {
        lista.push({
          id: `csv_${Date.now()}_${i}`,
          nome,
          series: isNaN(series!) ? undefined : series,
          repeticoes: isNaN(repeticoes!) ? undefined : repeticoes,
          carga: isNaN(carga!) ? undefined : carga,
          origem: 'academia',
          idOrigemAcademia: `linha_${i}`,
          concluidoHoje: false,
        });
      }
    }
    return lista;
  }

  static async sincronizar({
    urlConfigurada,
    textoFicha,
    conteudoArquivo,
    extensaoArquivo,
  }: {
    urlConfigurada?: string;
    textoFicha?: string;
    conteudoArquivo?: string;
    extensaoArquivo?: string;
  }): Promise<ResultadoSincronizacao> {
    let parsed: { exercicios: Exercicio[]; categorias?: CategoriaTreino[]; dadosGerais?: DadosGeraisCacador } = { exercicios: [] };

    // 1. URL fetch
    if (urlConfigurada && urlConfigurada.trim().length > 0) {
      try {
        const resp = await fetch(urlConfigurada);
        if (resp.ok) {
          const text = await resp.text();
          if (urlConfigurada.endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
            parsed = this.parseJson(text);
          } else {
            parsed = this.parseTextoCategorizado(text);
          }
          if (parsed.exercicios.length > 0) {
            return { ...parsed, metodo: 'URL Remota', sucesso: true };
          }
        }
      } catch {
        // Fallback
      }
    }

    // 2. File content
    if (conteudoArquivo) {
      if (extensaoArquivo === 'json' || conteudoArquivo.trim().startsWith('{') || conteudoArquivo.trim().startsWith('[')) {
        parsed = this.parseJson(conteudoArquivo);
      } else if (extensaoArquivo === 'csv') {
        parsed = { exercicios: this.parseCsv(conteudoArquivo) };
      } else {
        parsed = this.parseTextoCategorizado(conteudoArquivo);
      }
      if (parsed.exercicios.length > 0) {
        return { ...parsed, metodo: 'Arquivo Importado (ficha_cacador)', sucesso: true };
      }
    }

    // 3. Text
    if (textoFicha && textoFicha.trim().length > 0) {
      if (textoFicha.trim().startsWith('{')) {
        parsed = this.parseJson(textoFicha);
      } else {
        parsed = this.parseTextoCategorizado(textoFicha);
      }
      if (parsed.exercicios.length > 0) {
        return { ...parsed, metodo: 'Texto Estruturado do Caçador', sucesso: true };
      }
    }

    return {
      exercicios: [],
      metodo: 'Nenhum',
      erro: 'Nenhum dado válido encontrado. Cole o texto da ficha (ex: Treino A - Foco: Força ...) ou carregue o arquivo ficha_cacador.json.',
      sucesso: false,
    };
  }
}

