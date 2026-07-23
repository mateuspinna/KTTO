# KTTO - Learning Journal

> "O que você sabe, de verdade, sobre o que você estuda?"

KTTO é uma ferramenta pessoal de acompanhamento de aprendizado. Diferente de apps de 
flashcards ou simulados, o KTTO foca em documentar sua evolução cognitiva ao longo 
do tempo, combinando três pilares fundamentais do conhecimento.

---

## Filosofia

Todo conhecimento pode ser decomposto em três dimensões:

| Dimensão               | Pergunta central              | No KTTO                                              |
|------------------------|-------------------------------|------------------------------------------------------|
| Técnico-Conceitual     | O que é? Como funciona?       | Brain Dumps - registros livres do que você sabe      |
| Procedural-Normativo   | Como se faz? Qual a regra?    | Questões - banco pessoal com explicações analíticas  |
| Estratégico-Sistêmico  | Por que importa?              | (em desenvolvimento)                                 |

A cada Brain Dump, você externaliza seu conhecimento. A timeline mostra sua evolução. 
As questões testam aplicação prática. Os materiais conectam você às fontes.

---

## Funcionalidades

### Goals (Objetivos)
- Crie objetivos de estudo (concursos, certificações, crescimento pessoal)
- Acompanhe progresso geral com indicadores visuais

### Árvore de Conhecimentos
- Estruture conhecimentos em hierarquia flexível (infinitos níveis)
- Arraste e solte para reorganizar
- Marque itens como concluídos - grupos atualizam automaticamente

### Brain Dumps
- Registre tudo que você sabe sobre um tema em texto livre
- Categorize por assuntos
- Visualize sua evolução em uma timeline histórica
- Sem edição - cada Brain Dump é um retrato fiel do momento

### Questões
- Cadastre questões com alternativas flexíveis (A-E, V/F, etc.)
- Adicione explicações por alternativa (por que está certa ou errada)
- Visualize gabarito sob demanda
- Filtre por disciplina, assunto, dificuldade

### Materiais
- Registre links, PDFs, vídeos, livros
- Player de YouTube integrado
- Descreva capítulos, páginas ou trechos relevantes
- Sem upload - apenas referências

### Grafo
- Visualize seus conhecimentos como um mapa interconectado
- A ideia é visualizar como você estruturou o conhecimento em sua mente, podendo mudar ao longo do processo

---

## Stack

| Camada    | Tecnologia               |
|-----------|--------------------------|
| Backend   | .NET 8 (C#)              |
| ORM       | Entity Framework Core    |
| Banco     | SQLite                   |
| Frontend  | React + Vite             |
| HTTP      | Axios                    |
| Grafo     | ReactFlow                |
| Rotas     | React Router DOM         |

---

## Rodando o projeto

### Pré-requisitos
- .NET 8 SDK
- Node.js (LTS)

### Backend
cd KTTO
dotnet ef database update
dotnet run --launch-profile https

### Frontend
cd KTTO/frontend
npm install
npm run dev

Acesse: http://localhost:5173

---

## Princípios de Design

- Local first - Seus dados são seus. SQLite local, sem nuvem.
- Simplicidade - Cada funcionalidade resolve um problema real de estudo.
- Evolução visível - A timeline e o progresso mostram sua jornada.
- Flexível - Hierarquias livres, alternativas de tamanho variável.

---

## Roadmap

- [ ] Estratégico-Sistêmico (conexões entre conhecimentos)
- [ ] Modo escuro
- [ ] Exportação de dados
- [ ] Estatísticas de estudo

---

Feito com café e vontade de aprender.
