# ==================================================
# FICHA DE ATIVIDADES DO CAÇADOR
# Estrutura: Categorias → Exercícios
# Treino A, Treino B, Treino C...
# ==================================================

import json
from datetime import datetime

ARQUIVO_DADOS = "ficha_cacador.json"

# ==================================================
# ESTRUTURA PRINCIPAL
# ==================================================

class FichaCacador:
    def __init__(self):
        self.dados = {
            "dados_gerais": {
                "nome": "Caçador Shadow",
                "idade": "25",
                "nivel": "iniciante",
                "objetivo": "Superar os próprios limites e alcançar Rank S",
                "data_inicio": datetime.now().strftime("%d/%m/%Y")
            },
            "treinos": {
                "Treino A": {
                    "foco": "Força & Peitoral",
                    "exercicios": [
                        {
                            "nome": "Supino Reto com Barra",
                            "series": "4",
                            "repeticoes": "10",
                            "carga_intensidade": "60kg",
                            "concluido": False,
                            "observacoes": "Foco na contração máxima e amplitude"
                        },
                        {
                            "nome": "Desenvolvimento Militar",
                            "series": "3",
                            "repeticoes": "12",
                            "carga_intensidade": "35kg",
                            "concluido": False,
                            "observacoes": "Tronco firme e respiração controlada"
                        }
                    ]
                },
                "Treino B": {
                    "foco": "Costas & Resistência",
                    "exercicios": [
                        {
                            "nome": "Levantamento Terra",
                            "series": "3",
                            "repeticoes": "5",
                            "carga_intensidade": "100kg",
                            "concluido": False,
                            "observacoes": "Progressão segura de carga"
                        },
                        {
                            "nome": "Puxada Frontal",
                            "series": "4",
                            "repeticoes": "10",
                            "carga_intensidade": "55kg",
                            "concluido": False,
                            "observacoes": "Esmagar as dorsais na puxada"
                        }
                    ]
                },
                "Treino C": {
                    "foco": "Pernas & Agilidade",
                    "exercicios": [
                        {
                            "nome": "Agachamento Livre",
                            "series": "4",
                            "repeticoes": "8",
                            "carga_intensidade": "80kg",
                            "concluido": False,
                            "observacoes": "Manter postura ereta e core ativado"
                        }
                    ]
                }
            }
        }
        self.carregar()

    def salvar(self):
        with open(ARQUIVO_DADOS, "w", encoding="utf-8") as f:
            json.dump(self.dados, f, ensure_ascii=False, indent=4)

    def carregar(self):
        try:
            with open(ARQUIVO_DADOS, "r", encoding="utf-8") as f:
                self.dados = json.load(f)
        except FileNotFoundError:
            self.salvar()

    # ==============================================
    # CADASTRAR DADOS GERAIS
    # ==============================================
    def cadastrar_dados_gerais(self):
        print("\n" + "="*50)
        print("        📋 DADOS GERAIS DO CAÇADOR")
        print("="*50)
        self.dados["dados_gerais"]["nome"] = input("Nome: ") or self.dados["dados_gerais"]["nome"]
        self.dados["dados_gerais"]["idade"] = input("Idade: ") or self.dados["dados_gerais"]["idade"]
        self.dados["dados_gerais"]["nivel"] = (input("Nível (iniciante/intermediario/avancado): ") or self.dados["dados_gerais"]["nivel"]).lower()
        self.dados["dados_gerais"]["objetivo"] = input("Objetivo principal: ") or self.dados["dados_gerais"]["objetivo"]
        self.salvar()
        print("✅ Dados salvos com sucesso!")

    # ==============================================
    # CRIAR NOVA CATEGORIA DE TREINO
    # ==============================================
    def criar_treino(self, letra, foco):
        chave = f"Treino {letra.upper().strip()}"
        if chave in self.dados["treinos"]:
            print(f"⚠️ {chave} já existe!")
            return False
        
        self.dados["treinos"][chave] = {
            "foco": foco,
            "exercicios": []
        }
        self.salvar()
        print(f"✅ {chave} criado com sucesso! Foco: {foco}")
        return True

    # ==============================================
    # ADICIONAR EXERCÍCIO DENTRO DE UM TREINO
    # ==============================================
    def adicionar_exercicio(self, treino_nome, nome, series, repeticoes, carga, obs=""):
        if treino_nome not in self.dados["treinos"]:
            print(f"❌ Treino '{treino_nome}' não existe! Crie ele primeiro.")
            return False
        
        exercicio = {
            "nome": nome,
            "series": series,
            "repeticoes": repeticoes,
            "carga_intensidade": carga,
            "concluido": False,
            "observacoes": obs
        }
        
        self.dados["treinos"][treino_nome]["exercicios"].append(exercicio)
        self.salvar()
        print(f"✅ Exercício '{nome}' adicionado ao {treino_nome}!")
        return True

    # ==============================================
    # MARCAR EXERCÍCIO COMO CONCLUÍDO
    # ==============================================
    def marcar_concluido(self, treino_nome, indice):
        if treino_nome not in self.dados["treinos"]:
            print(f"❌ Treino não encontrado!")
            return
        
        try:
            self.dados["treinos"][treino_nome]["exercicios"][indice]["concluido"] = True
            self.salvar()
            print("✅ Exercício marcado como concluído!")
        except IndexError:
            print("❌ Número do exercício inválido!")

    # ==============================================
    # EXIBIR FICHA COMPLETA
    # ==============================================
    def exibir_ficha(self):
        dg = self.dados["dados_gerais"]
        print("\n" + "="*60)
        print("               🏹 FICHA DE ATIVIDADES DO CAÇADOR")
        print("="*60)
        print(f" Nome:     {dg['nome']}")
        print(f" Idade:    {dg['idade']} anos")
        print(f" Nível:    {dg['nivel'].capitalize()}")
        print(f" Objetivo: {dg['objetivo']}")
        print(f" Início:   {dg['data_inicio']}")
        print("-"*60)

        if not self.dados["treinos"]:
            print("\n 📂 Nenhum treino cadastrado ainda.")
            return

        # MOSTRA CADA TREINO COM SEUS EXERCÍCIOS
        for treino_nome, treino_dados in self.dados["treinos"].items():
            print(f"\n 📁 {treino_nome}")
            print(f"    Foco: {treino_dados['foco']}")
            print(f"    {'Nº':<4} {'Exercício':<25} {'Séries':<8} {'Reps':<8} {'Carga':<12} {'Status'}")
            print("    " + "-"*58)

            if not treino_dados["exercicios"]:
                print("    Nenhum exercício cadastrado.")
                continue

            for i, ex in enumerate(treino_dados["exercicios"], 1):
                status = "✅ CONCLUÍDO" if ex["concluido"] else "⬜ Pendente"
                print(f"    {i:<4} {ex['nome']:<25} {ex['series']:<8} {ex['repeticoes']:<8} {ex['carga_intensidade']:<12} {status}")
                if ex.get("observacoes"):
                    print(f"        Obs: {ex['observacoes']}")
            print()

    # ==============================================
    # MENU PRINCIPAL
    # ==============================================
    def menu(self):
        while True:
            print("\n" + "="*50)
            print("            🏹 MENU PRINCIPAL")
            print("="*50)
            print(" 1. Cadastrar dados gerais")
            print(" 2. Criar nova categoria de treino (Treino A, B, C...)")
            print(" 3. Adicionar exercício a um treino")
            print(" 4. Marcar exercício como concluído")
            print(" 5. Ver ficha completa")
            print(" 0. Sair")
            print("-"*50)
            
            opcao = input(" Escolha uma opção: ").strip()

            if opcao == "1":
                self.cadastrar_dados_gerais()

            elif opcao == "2":
                letra = input("\n Letra do treino (A, B, C...): ")
                foco = input(" Foco do treino (ex: Força, Resistência, Agilidade): ")
                self.criar_treino(letra, foco)

            elif opcao == "3":
                treinos_disponiveis = list(self.dados["treinos"].keys())
                if not treinos_disponiveis:
                    print("⚠️ Nenhum treino cadastrado! Crie um treino primeiro (opção 2).")
                    continue
                print("\n Treinos disponíveis:", ", ".join(treinos_disponiveis))
                treino_escolhido = input(" Digite o nome exato do treino: ").strip()
                if treino_escolhido not in self.dados["treinos"]:
                    print("❌ Treino não encontrado.")
                    continue
                nome_ex = input(" Nome do exercício: ")
                series = input(" Quantidade de séries: ")
                reps = input(" Repetições por série: ")
                carga = input(" Carga / Intensidade (ex: 60kg): ")
                obs = input(" Observações (opcional): ")
                self.adicionar_exercicio(treino_escolhido, nome_ex, series, reps, carga, obs)

            elif opcao == "4":
                treinos_disponiveis = list(self.dados["treinos"].keys())
                if not treinos_disponiveis:
                    print("⚠️ Nenhum treino cadastrado.")
                    continue
                print("\n Treinos:", ", ".join(treinos_disponiveis))
                treino_escolhido = input(" Nome do treino (ex: Treino A): ").strip()
                try:
                    num = int(input(" Número do exercício (1, 2...): ")) - 1
                    self.marcar_concluido(treino_escolhido, num)
                except ValueError:
                    print("❌ Digite um número válido!")

            elif opcao == "5":
                self.exibir_ficha()

            elif opcao == "0":
                print("🏹 Saindo... Ficha salva em ficha_cacador.json!")
                break

            else:
                print("❌ Opção inválida!")


# ==================================================
# EXECUTAR PROGRAMA
# ==================================================
if __name__ == "__main__":
    ficha = FichaCacador()
    ficha.menu()
