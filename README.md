# Sinos de Vhar — website
Site estático de várias páginas independentes (Início, O jogo, Gameplay, Classes, Builds, Itens, Download e Histórico), com compêndio em PT-BR. O código deste site não contém executável, saves de jogadores, código-fonte do jogo ou credenciais. Pacotes públicos oficiais podem ser disponibilizados como assets de GitHub Releases.

## Publicação
Suba os arquivos da raiz deste site para um repositório próprio. Ative Settings → Pages → Deploy from a branch → main / (root). Os caminhos são relativos, preparados para Github Pages.

## Visualização local
Execute `python -m http.server 8000` nesta pasta e abra http://localhost:8000. O catálogo é carregado via JSON e requer HTTP.
 
## Dados
Catálogo: 387 itens-base; extraído do Jogo(1).pck de 29/12/2026, com todos os intervalos de raridade e tooltips de exemplos de nível 40 sem aprimoramento (nível 1 para consumíveis). Afixos são sorteados, não são promessas de valores fixos. Os efeitos especiais são os descritos pelo jogo. As builds são recomendações de sinergia validadas anteriormente, e não ranking de DPS universal. Gameplay de sessões locais de teste da versão anterior, 60 FPS, sem usar conta ou saves reais. Versão do catálogo e builds explicitada no site.

## Identidade visual
A interface foi inspirada na HUD e no menu originais; os seis personagens foram renderizados diretamente do jogo. Modelos KayKit (CC0). Ícones game-icons.net (CC BY 3.0), créditos mantidos nas páginas.


## Tier list da Torre

18 builds, três por classe, navegação por classe e filtro S/A/B/C/D. Seis desafios de Tormento V por build (199, 200, 499, 500, 999 e 1000, isolados, até 120 s). Condições de teste e critério de tier constam na tela e no campo ranking_method. O resultado não representa uma subida contínua. Vídeos nativos de 60 FPS de cada build, gravados com o próprio jogo no andar 199. 


## Publicação de versões do jogo

As abas Download e Histórico consultam as publicações oficiais automaticamente, sem editar o HTML a cada versão. Para publicar uma versão validada:

1. Teste o pacote público Windows (extração, executável, arquivos dependentes, preservação de progresso e compatibilidade da versão). Não inclua saves, código-fonte do jogo ou credenciais.
2. Crie uma GitHub Release com tag única de versão (ex. `v1.0.0`), nome legível e notas detalhadas. Inclua uma linha `<!-- vhar:validated -->` somente após validar o pacote.
3. Nas notas, use seções Markdown (`## Novidades`, `## Balanceamento`, `## Correções`, `## Compatibilidade`) e listas com mudanças concretas.
4. Anexe o pacote `Sinos-de-Vhar-Windows.zip` (ou `Sinos-de-Vhar-Windows-v1.0.0.zip`). Opcionalmente, anexe também `Sinos-de-Vhar-Windows.zip.sha256` para conferência de integridade. O site exibe o digest SHA-256 reportado pelo GitHub, quando disponível.
5. Só publique como versão estável (sem draft e sem prerelease) após as validações. O site seleciona a release estável validada mais recente **por data de publicação** e mantém as anteriores. Releases incompletas, experimentais ou sem ZIP Windows não aparecem.
6. Confira [Download](https://tunikin.github.io/sinos-de-vhar/download.html) e [Histórico](https://tunikin.github.io/sinos-de-vhar/historico.html). Se a API pública do GitHub estiver temporariamente indisponível, as páginas informam e oferecem o link oficial e botão de nova tentativa. Nunca mostram um download não verificado.

As notas são renderizadas como texto seguro (suporte a títulos, listas, negrito, código e parágrafos), sem HTML arbitrário. A marca de validação não é mostrada.

### Retirar versão e fazer rollback

Se uma versão apresentar problemas, marque-a como prerelease ou retire a marca `<!-- vhar:validated -->` da descrição (de preferência substitua por `<!-- vhar:withdrawn -->` e informe a razão nas notas). Não exclua releases anteriores nem sobrescreva seus arquivos. Após nova consulta ao GitHub, a versão estável validada anterior volta automaticamente ao destaque do Download; as demais versões validadas estão no arquivo de versões anteriores. O Histórico mantém as notas da versão retirada em uma seção claramente não recomendada, sem botão de download direto. Quando a versão for corrigida, publique uma nova tag validada.
