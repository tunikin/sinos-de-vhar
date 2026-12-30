# Sinos de Vhar — website
Site estático de várias páginas independentes (Início, O jogo, Gameplay, Classes, Builds, Itens, Download e Histórico), com compêndio em PT-BR. O código deste site não contém executável, saves de jogadores, código-fonte do jogo ou credenciais. Pacotes públicos oficiais podem ser disponibilizados como assets de GitHub Releases.

## Publicação
Suba os arquivos da raiz deste site para um repositório próprio. Ative Settings → Pages → Deploy from a branch → main / (root). Os caminhos são relativos, preparados para Github Pages.

## Visualização local
Execute `python -m http.server 8000` nesta pasta e abra http://localhost:8000. O catálogo é carregado via JSON e requer HTTP.
 
## Dados
Catálogo: 415 itens-base conferidos com a fonte da v0.8.6 (29/12/2026), incluindo 28 novos itens de missão. Intervalos de raridade e fichas de exemplos de nível 40 sem aprimoramento (nível 1 para itens empilháveis). As fichas de equipamentos preservam as rolagens reais de referência; os novos objetos de missão usam os dados e campos de tooltip nativos. A página de Classes lista as 48 habilidades, seus ícones originais e valores-base ajustados pelo balanceamento de classe no nível 40. Afixos são sorteados, não são promessas de valores fixos. Os efeitos especiais são os descritos pelo jogo. As builds são recomendações de sinergia validadas anteriormente; os tiers e resultados são históricos e ainda não foram revalidados na v0.8.6. Não representam ranking de DPS universal. Gameplay de sessões locais de teste da versão anterior, 60 FPS, sem usar conta ou saves reais. Versão do catálogo e builds explicitada no site.

## Identidade visual
A interface foi inspirada na HUD e no menu originais; os seis personagens foram renderizados diretamente do jogo. Modelos KayKit (CC0). Ícones game-icons.net (CC BY 3.0), créditos mantidos nas páginas.


## Tier list da Torre

18 builds históricas, três por classe, navegação por classe e filtro S/A/B/C/D. A classificação antiga permanece identificada como referência, não como medição da versão v0.8.6. Seis desafios de Tormento V por build (199, 200, 499, 500, 999 e 1000, isolados, até 120 s). Condições de teste e critério de tier constam na tela e no campo ranking_method. O resultado não representa uma subida contínua. Vídeos nativos de 60 FPS de cada build, gravados com o próprio jogo no andar 199. 


## Publicação de versões do jogo

As abas Download e Histórico consultam as releases automaticamente. **Somente a versão atual pode ter um pacote público.** O histórico das notas permanece público, mesmo para versões sem ZIP. Não armazenar pacotes antigos, cópias de segurança, arquivos de personagem, código-fonte do jogo ou credenciais no repositório público.

1. Teste o novo pacote Windows (extração, executável, dependências, saves e compatibilidade). Faça uma cópia privada da versão anterior acessível apenas ao proprietário e confirme a integridade e a possibilidade de restauração antes de remover os assets públicos antigos.
2. Prepare uma GitHub Release com tag única, nome e notas específicas em Markdown. Inclua `<!-- vhar:validated -->` após validar o pacote, e `<!-- vhar:current -->` para designar a única versão pública atual.
3. Anexe ao lançamento atual o pacote `Sinos-de-Vhar-Windows.zip` (ou sua variante com a tag, ex. `Sinos-de-Vhar-Windows-v1.0.0.zip`). Opcionalmente, anexe o checksum correspondente; o site mostra o SHA-256 do asset quando reportado pelo GitHub.
4. Retire a marca `<!-- vhar:current -->` das outras releases e remova seus ZIPs e checksums públicos **somente após verificar a cópia privada**. Conserve as releases e suas notas, mas não os pacotes. Só publique a atual como estável (não draft nem prerelease).
5. Confira [Download](https://tunikin.github.io/sinos-de-vhar/download.html) e [Histórico](https://tunikin.github.io/sinos-de-vhar/historico.html). Sem marca current (compatibilidade com a primeira release), o site considera exclusivamente a publicação mais recente que não for um pré-lançamento experimental. Uma release atual retirada, não validada, sem ZIP, ou marca current duplicada deixa o Download indisponível; o site jamais seleciona automaticamente um pacote antigo.

As notas são renderizadas como texto seguro, sem HTML arbitrário ou botões de download dos pacotes antigos. As marcas internas não são mostradas. Se a API do GitHub estiver indisponível, o site não oferece um download desatualizado.

### Retirar versão e fazer rollback (proprietário)

Se a versão atual tiver um problema, substitua a marca de validação por `<!-- vhar:withdrawn -->` e informe a razão nas notas. Mantenha a release como histórico, retirando o pacote público após arquivamento privado e verificado. O Download fica indisponível enquanto nenhuma versão atual validada estiver publicada.

Para rollback, restaure exclusivamente o ZIP privado escolhido e publique-o como nova release atual validada **ou** restaure o asset da release antiga e mova a marca `<!-- vhar:current -->` para ela. Confirme que existe exatamente uma marca current, que só o pacote atual está público, e que o antigo problemático permanece arquivado de forma privada. A página exibirá apenas esse pacote restaurado; todas as notas seguem no histórico.

O Histórico exibe a versão pública atual primeiro (inclusive após rollback), seguida das demais em ordem SemVer decrescente, independentemente da data em que as notas foram publicadas. Tags fora do padrão SemVer ficam ao fim, por data de publicação.
