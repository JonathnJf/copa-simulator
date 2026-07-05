# ⚽ Copa Simulator — Monte Carlo da Copa 2026

Simulador estatístico que busca o calendário e os resultados reais da Copa do
Mundo 2026, fixa tudo que já aconteceu e simula milhares de vezes o restante do
torneio ("e se") para estimar a probabilidade de cada seleção ainda viva ser
campeã, chegar à final, semi ou quartas.

## Como rodar

```bash
npm install
npm run simulate           # 100 mil simulações (padrão)
npm run simulate -- 500000 # quantidade customizada
```

Ao final, abre-se um relatório visual em `reports/simulate.html` (veja abaixo).

## Como funciona

1. **Fonte real** (`src/source.ts`) — busca o calendário oficial da Copa 2026 em
   [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json)
   (sem API key): as 48 seleções, os 12 grupos e os resultados já ocorridos.
2. **Ratings Elo** (`src/data/teams.ts`) — cada seleção tem uma força numérica
   aproximada (fonte sugerida: https://eloratings.net).
3. **Elo → gols esperados** (`src/model.ts`) — a diferença de Elo vira uma razão
   de forças (`10^(diff/400)`, como no Elo clássico), distribuída sobre uma
   linha de base de ~1.35 gols por time (média histórica de Copas).
4. **Distribuição de Poisson** — os gols de cada time em cada jogo são sorteados
   de uma Poisson com o lambda calculado acima. É o modelo clássico de placares
   no futebol.
5. **Mata-mata real** (`src/whatIf.ts`) — percorre o chaveamento oficial da FIFA
   (numeração 1–104): partidas já decididas contam o resultado real; partidas
   pendentes são simuladas pelo modelo de Elo/Poisson, com pênaltis levemente
   enviesados pro favorito em caso de empate.
6. **Monte Carlo** (`src/index.ts`) — repete a simulação do restante do torneio
   N vezes e conta as frequências entre as seleções ainda vivas.

## Relatório visual

Cada execução gera um relatório HTML auto-contido em `reports/simulate.html` —
abra direto no navegador. Mostra:

- Gráfico de barras com a probabilidade de título por seleção (tooltip ao passar
  o mouse ou navegar com teclado)
- Tabela completa com Elo, título, final, semi e quartas
- As 12 tabelas de grupo, calculadas a partir dos placares já ocorridos

Sem dependências externas (funciona offline depois de gerado), com suporte a
modo escuro. Gerado por `src/report.ts`.

## Simplificações conhecidas (e ótimos exercícios de evolução)

- **Sem fator casa** → EUA/México/Canadá jogam em casa; adicionar um bônus de
  Elo (~+80) para os anfitriões é um ajuste clássico.
- **Elo estático durante o torneio** → atualizar o Elo com base nos resultados
  reais já ocorridos deixaria o "e se" mais dinâmico.
- **Sem prorrogação modelada separadamente** → o placar de `score.p`/`score.et`
  da fonte já resolve o empate quando o jogo real aconteceu; para partidas
  simuladas, hoje o empate vai direto pro "sorteio de pênaltis" sem modelar os
  30 minutos extras.
- **Sem cache local do JSON da fonte externa** → cada execução refaz o fetch;
  cachear em disco evitaria depender de rede a cada rodada.

## Ideias de próximos passos

- Comparar as previsões do modelo com os resultados reais da Copa (calibração!)
- Intervalo de confiança das probabilidades (rodar em blocos e medir a variância)
- Buscar Elo automaticamente de uma API/scraping em vez de hardcode
- Botão "regerar" no próprio relatório HTML, chamando um pequeno servidor local
  que dispara uma nova rodada de simulação sem voltar ao terminal
