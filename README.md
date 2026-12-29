# Sinos de Vhar — website
Site estático de várias páginas independentes (Início, O jogo, Gameplay, Classes, Builds e Itens), com compêndio em PT-BR. Não contém o executável, saves de jogadores, código-fonte do jogo ou credenciais.

## Publicação
Suba os arquivos da raiz deste site para um repositório próprio. Ative Settings → Pages → Deploy from a branch → main / (root). Os caminhos são relativos, preparados para Github Pages.

## Visualização local
Execute `python -m http.server 8000` nesta pasta e abra http://localhost:8000. O catálogo é carregado via JSON e requer HTTP.
 
## Dados
Catálogo: 387 itens-base; extraído do Jogo(1).pck de 29/12/2026, com todos os intervalos de raridade e tooltips de exemplos de nível 40 sem aprimoramento (nível 1 para consumíveis). Afixos são sorteados, não são promessas de valores fixos. Os efeitos especiais são os descritos pelo jogo. As builds são recomendações de sinergia validadas anteriormente, e não ranking de DPS universal. Gameplay de sessões locais de teste da versão anterior, 60 FPS, sem usar conta ou saves reais. Versão do catálogo e builds explicitada no site.

## Identidade visual
A interface foi inspirada na HUD e no menu originais; os seis personagens foram renderizados diretamente do jogo. Modelos KayKit (CC0). Ícones game-icons.net (CC BY 3.0), créditos mantidos nas páginas.
