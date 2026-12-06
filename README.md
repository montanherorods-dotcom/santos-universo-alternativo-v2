# Santos Universo Alternativo

Nome: Novo projeto Santos

Crie um "Simulador de Futebol - Universo Alternativo (Base 2000)" com visual moderno e limpo nas cores preto, branco e dourado (focado no Santos FC, mas gerenciando todas as competições). Salve todos os dados automaticamente no LocalStorage do navegador e inclua botões de "Exportar Backup (JSON)" e "Importar Backup".



O sistema deve ter 5 abas principais: Calendário & Jogos, Classificação & Chaves, Elenco Santos, Estatísticas e Virada de Temporada, obedecendo rigorosamente às seguintes regras:



1. Calendário Sequencial (Alternância 1x1) e Simulação Rodada a Rodada:

- 1º Semestre (30 Datas): Alternar rigorosamente 1 jogo de Estadual e 1 jogo de Copa desde a 1ª data (Data 1: Paulista R1 -> Data 2: Preliminar Copa BR/Mercosul Ida -> Data 3: Paulista R2 -> Data 4: Preliminar Volta -> Data 5: Paulista R3 -> Data 6: Grupos Lib/Mercosul R1 e Copa BR Fase 1 Ida ... até Data 29: Final Copa Volta e Data 30: Paulista R15). Times sem preliminar folgam nas Datas 2 e 4.

- 2º Semestre (25 Datas): Séries A, B e C simultâneas.

- Encerramento do Ano (2 Datas no fim do ano): Data 56: Mundial de Clubes; Data 57: Recopa do Brasil.

- Mecânica Sem Spoiler + Revisão Livre: Todos os confrontos da temporada já aparecem agendados, mas os placares dos adversários ficam ocultos (- x -) até eu salvar a súmula do jogo do Santos naquela rodada (ou clicar em "Simular Esta Rodada" quando o Santos não jogar). O motor deve usar os resultados reais de 2000 (respeitando mando de campo) quando os times estiverem na mesma divisão real e simular o restante com base no Rating Técnico da divisão real. Permitir clicar e editar manualmente qualquer placar já liberado a qualquer momento, recalculando as tabelas imediatamente.



2. Regras das Competições e Participantes Iniciais (Base Real 1999, sem caso Sandro Hiroshi):

- Campeonato Paulista (15 jogos): 16 clubes (Santos, Corinthians, Palmeiras, São Paulo, Portuguesa, Guarani, Ponte Preta, Rio Branco-SP, União Barbarense, Mogi Mirim, Inter de Limeira, Matonense, Portuguesa Santista, Araçatuba, América-SP, Botafogo-SP) em turno único de pontos corridos. 1º colocado campeão; 2 piores caem.

- Copa Libertadores (16 clubes | Máx. 12 jogos): Atual Camp. Lib (Palmeiras), Atual Camp. Mercosul (Flamengo), 2 BRA (Corinthians, Juventude), 2 ARG (River Plate, Boca Juniors), 8 fixos (Bolívar, Universidad de Chile, Atlético Nacional, LDU, Cerro Porteño, Universitario, Peñarol, Deportivo Táchira) + 2 vagas extras dos países (dentre os 8) com título mais antigo (em 2000: Paraguai [Olimpia] e Chile [Universidad Católica]; regra dinâmica atualiza o país se algum dos 8 vencer Lib ou Mercosul). 4 grupos de 4 (6 jogos, sem repetir país). Avançam 2 por grupo para Quartas (2), Semi (2) e Final (2). Os 3º colocados migram para as Quartas da Mercosul.

- Copa Mercosul (12 a 14 jogos): Preliminar com 8 clubes (Oriente Petrolero x Cobreloa, Millonarios x Emelec, Sportivo Luqueño x Sporting Cristal, Defensor x Estudiantes de Mérida = 4 avançam). Grupos (16 clubes): 2 BRA (Atlético-MG, Vitória), 2 ARG (San Lorenzo, Rosario Central), 8 fixos (The Strongest, Colo-Colo, América de Cali, El Nacional, Guarani-PAR, Alianza Lima, Nacional-URU, Caracas) + 4 da Preliminar em 4 grupos de 4 (6 jogos, sem repetir país). Avança apenas o 1º de cada grupo (4 times), cruzando com os 4 terceiros da Libertadores nas Quartas (2), Semi (2) e Final (2).

- Copa do Brasil (64 clubes na 1ª fase | 10 a 14 jogos): Todos os 72 clubes das Séries A, B e C, EXCETO os brasileiros na Libertadores e Mercosul (Palmeiras, Flamengo, Corinthians, Juventude, Atlético-MG, Vitória). Os excedentes (piores da Série C) jogam preliminar (ida e volta) para fechar 64. Mata-mata ida e volta; na 1ª e 2ª fases, visitante que vencer a ida por 2+ gols elimina a volta.

- Brasileirão Série A (20 clubes | Máx. 25 jogos): Corinthians, Atlético-MG, Vitória, São Paulo, Cruzeiro, Ponte Preta, Vasco, Guarani, Atlético-PR, Palmeiras, Santos, Sport, Coritiba, Flamengo, Portuguesa, Internacional, Grêmio, Botafogo-RJ, Goiás, Santa Cruz. Turno único (19 jogos). Caem os 2 piores. Os 8 melhores vão ao mata-mata ida e volta (1ºx8º, 2ºx7º, 3ºx6º, 4ºx5º). Campeão vai à Lib; Vice e 3º vão à Mercosul (com efeito cascata para 4º/5º).

- Brasileirão Série B (20 clubes | Máx. 25 jogos): Gama, Juventude, Paraná, Botafogo-SP, Bahia, Vila Nova-GO, Ceará, América-MG, Criciúma, Avaí, Londrina, Remo, Paysandu, Sampaio Corrêa, CRB, América-RN, Joinville, XV de Piracicaba, Fluminense, São Caetano. Mesmo formato da Série A. Sobem os 2 finalistas; caem os 5 piores.

- Brasileirão Série C (32 clubes | Máx. 22 jogos): 5 rebaixados da B (Desportiva-ES, Tuna Luso-PA, Caxias-RS, ABC-RN, União São João-SP) + 27 representantes estaduais (1 por estado/DF com base nos estaduais de 1999 fora de A e B, deixando painel editável para ajuste rápido antes de iniciar o ano). 4 grupos de 8 em ida e volta (14 jogos). Avançam 4 por grupo (16 times) para Oitavas (2), Quartas (2), Semi (2) e Final (2). Sobem 5 para a Série B (4 semifinalistas + melhor eliminado nas Quartas).

- Mundial de Clubes e Recopa do Brasil (Fim do ano, 1 jogo neutro cada): Mundial (Camp. Lib x Camp. Europeu); Recopa (Camp. BR Série A x Camp. Copa BR).



3. Súmula do Santos e Elenco Estilo Championship Manager:

- Elenco: Cadastro manual organizado por posição: G, LD, Z, LE, V, MC, M, A. Campos: Nome do Atleta, Nome do Paralelo, Numeração, Ano de Nascimento (calculando idade automaticamente pelo ano da temporada), País (com bandeira), Posição Detalhada estilo CM (GK; combinação múltipla de setores D, DM, M, AM, A com lados D, C, E, ex: D/DM DC; e a opção PL C fixa apenas para Centroavante) e Tabela de Carreira (Ano | Clube | J | G).

- Display do Card no Elenco: Linha 1: [Nº] [NOME EM CAIXA ALTA]; Linha 2: [Bandeira] [Idade] [Posição CM]; Linha 3: [Nome do Paralelo em fonte menor]. Clicar abre modal com Ano de Nascimento, edição e Tabela de Carreira.

- Súmula: Ao clicar em um jogo do Santos, mostrar elenco agrupado por setor (G, LD, Z, LE, V, MC, M, A) para inserir manualmente placar, 11 titulares, até 3 reservas, autores dos gols e cartões (amarelos e vermelhos).



4. Estatísticas e Virada de Temporada:

- Estatísticas: Jogos totais do Santos, aproveitamento, títulos e ranking automático de atletas (Jogos, Titular, Reserva, Gols, Amarelos, Vermelhos).

- Virada de Temporada: Botão "Encerrar Temporada e Gerar Próximo Ano" que adiciona automaticamente a linha do ano na Tabela de Carreira de cada jogador do Santos, aplica acessos, descensos e vagas continentais dinâmicas, e abre campos editáveis (com sugestões históricas) para os 2 promovidos da A2 Paulista e os 27 estaduais da Série C.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/bef8ce68-bc23-4fab-af56-c7d0f943f629).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
