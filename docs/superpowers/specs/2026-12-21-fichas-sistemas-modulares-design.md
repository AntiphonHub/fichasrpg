# Fichas e sistemas modulares

Rascunho de produto e contrato do backend para revisão.

## Objetivo

Um mestre pode montar o modelo de ficha da campanha, adaptá-lo enquanto joga e guardar o trabalho para outras mesas. Um jogador que já participa da mesa pode criar sua ficha usando a estrutura definida pelo mestre. A biblioteca também oferece presets e modelos que outros criadores decidiram publicar.

A primeira entrega inclui o editor de modelos no backend, a biblioteca pessoal, o catálogo, a escolha do modelo na criação da mesa, fichas preenchidas, ajustes de recursos e inventário. Fórmulas, automações entre campos, regras dos sistemas, rolagens, encontros, NPCs e VTT têm fluxos próprios.

## Modelo, mesa e personagem

```text
Meus sistemas · Presets · Comunidade
               ↓ adotar ou adaptar
      Modelo de ficha daquela mesa
               ↓ preencher
   Ficha do personagem · Inventário · Histórico
```

| Entidade | O que guarda | Quem controla |
| --- | --- | --- |
| Sistema reutilizável | Nome, descrição, capa opcional, créditos, seções, campos e dados da publicação. | O criador. Presets são mantidos pela plataforma. |
| Modelo da mesa | Cópia da versão adotada, ajustes da mesa, créditos, revisão e definições arquivadas. | O mestre da mesa. |
| Ficha de personagem | Nome do personagem, dono, valores por ID de campo, revisão, inventário e histórico. | O jogador dono e o mestre, conforme as permissões de cada ação. |

O backend atual já guarda o modelo embutido em `mesa.system`, com revisão e campos arquivados. A abordagem proposta mantém essa cópia dentro da mesa e acrescenta um catálogo de modelos reutilizáveis. Uma referência dinâmica ao catálogo facilitaria distribuir atualizações, mas acoplaria fichas ativas às mudanças do autor original. A cópia permite que cada campanha evolua no seu ritmo e dá uma base para oferecer adoção explícita de versões no futuro.

## Editor do modelo de ficha

Um modelo tem seções ordenadas e campos ordenados dentro de cada seção. O mestre pode adicionar, renomear, mover, reordenar e arquivar campos durante a campanha. Mover um campo entre seções preserva seu identificador. Arquivar uma seção arquiva seus campos ativos.

| Tipo inicial | Exemplo | Regra de valor |
| --- | --- | --- |
| Texto | Ocupação, histórico, observações | Texto livre, com apresentação em uma linha ou várias linhas e valor padrão opcional. |
| Número | PV, Sanidade, PM, perícias | Número finito, com valor padrão opcional. Pode ter ajuste rápido. |
| Caixa de seleção | Inspirado, abalado, condição ativa | Valor booleano, com padrão opcional. |
| Seleção única | Treinamento, categoria, grau de proficiência | Lista de opções definidas pelo mestre. Cada opção tem um ID estável, o que preserva o valor quando ela é renomeada. |

Proposta para a primeira versão: campos opcionais, IDs estáveis e seções que o mestre pode montar como quiser. **Atributos**, **Perícias** e **Habilidades** são exemplos de seções. Cada sistema define seus nomes, campos e ordem. O mestre pode editar as definições existentes ou criar outras, inclusive depois de criar a mesa.

### Recursos com barra e slider

Qualquer campo numérico pode ser exibido como recurso, por exemplo **PV**, **Mana**, **Sanidade** ou **Energia**. O nome, o valor atual e os limites partem da configuração do mestre. O recurso pode usar um máximo fixo ou o valor de outro campo numérico na mesma ficha. O mínimo da escala pode começar em zero e ser configurado por recurso.

Exemplo de configuração com os valores de uma ficha:

```text
Recursos
  PV         14 / 20  [barra] [−] [+]  máximo = campo PV máximo
  Sanidade   12 / 15  [barra] [−] [+]  máximo = 15
  Mana        7 / 10  [barra] [−] [+]  máximo = campo Mana máxima

Atributos
  Força              3  [número]
  Inteligência       2  [número]

Perícias
  Investigação       5  [número]
  Treinamento          [seleção: destreinado, treinado, veterano]
```

Proposta de interface: a barra mostra o progresso. Quando houver uma escala válida, o mestre pode habilitar um slider para ajustar o valor. O campo numérico e os botões de ajuste também ficam disponíveis para digitar um valor exato ou aplicar dano, cura e gastos durante a sessão. O slider, a barra e o campo numérico operam sobre o mesmo valor. Campos com máximo ausente ou escala inválida têm ajuste numérico. A escala visual e a política de aceitar valores fora dela são configurações distintas.

### Listas de habilidades e outras entradas repetíveis

Uma seção fixa funciona para atributos e perícias que todos os personagens devem ter. Para habilidades que cada personagem adquire ao longo da campanha, a proposta é um **grupo repetível**. O mestre define os campos de cada entrada uma vez, por exemplo nome, descrição, custo e usos restantes. Na ficha, cada habilidade criada recebe valores e ID próprios. A mesma estrutura pode servir para magias, talentos e condições. A primeira versão pode começar com seções fixas e introduzir grupos repetíveis numa etapa seguinte, com permissões para o jogador adicionar e remover entradas a definir.

### Evolução durante a campanha

- Fichas guardam valores pelo ID do campo. Renomear, mover e reordenar preservam os valores já gravados.
- Criar uma ficha aplica os valores padrão da revisão atual aos campos sem valor enviado. Alterar um padrão vale para fichas criadas depois da edição. Um campo adicionado depois aparece vazio nas fichas existentes, até ser preenchido.
- Campos arquivados saem do formulário de edição e mantêm sua definição e os valores históricos. A API rejeita alterações em IDs arquivados. Trocar o tipo de um ID, reutilizar um ID arquivado ou substituir o sistema de uma mesa com fichas exige um fluxo de migração próprio.
- O editor envia a revisão do modelo que abriu. Se o mestre tiver alterado a estrutura em outra aba, a API devolve conflito para recarregar antes de salvar.

## Biblioteca, presets e catálogo

### Criar, adotar e adaptar

Ao criar a mesa, o mestre pode montar um sistema do zero, escolher um preset, usar um sistema que já salvou ou usar um sistema publicado pela comunidade. Pode revisar e adaptar a estrutura antes de salvar, e continuar editando depois. A mesa guarda a cópia e a origem adotada. O mestre também pode salvar o modelo atual da mesa em **Meus sistemas** para reutilizar o que criou ao longo da campanha.

O catálogo de presets deve comportar D&D 5e, Call of Cthulhu, Tormenta 20, Vampire: The Masquerade, Ordem Paranormal e Assimilação. Cada preset precisa de uma spec de conteúdo com edição, seções, campos, tipos, padrões e recursos. O motor e os fluxos podem ser validados com modelos próprios antes de fechar o conteúdo de cada preset.

A [pesquisa comparativa de criação de personagens](2026-12-21-pesquisa-criacao-de-personagens.md) reúne os fluxos de D&D 2024, Vampiro V5 e Tormenta20 Jogo do Ano e identifica os componentes do editor que eles usam.

O primeiro preset tem uma [pesquisa própria de criação de ficha para D&D 2024](2026-12-21-preset-dnd-2024-criacao-de-ficha.md), com o fluxo inicial, os catálogos de referência e o mapa de campos.

**Sistemas usados como base** é a lista de créditos visível ao autor e na publicação. Ao clonar um preset ou um modelo da comunidade, a API inclui a origem automaticamente. O crédito preserva o nome do sistema, a revisão ou edição de origem e, quando houver, o `@` do autor. A proveniência via cópia mantém também as referências já creditadas pela base. Um sistema feito do zero pode ficar sem créditos. A lista aceita mais de uma referência, sem implicar uma operação de mesclagem automática de estruturas.

### Publicar e atualizar

- Um modelo novo começa privado. Seu autor pode publicar uma versão contendo nome, descrição, capa, créditos, seções, campos ativos e padrões. Fichas preenchidas, inventário e histórico ficam restritos à mesa.
- Proposta para atualização: o autor edita um rascunho e publica suas alterações explicitamente. O catálogo mostra a última versão publicada, e a mesa que escolher essa versão guarda a própria cópia. Mudanças no rascunho continuam visíveis ao autor até publicar.
- Retirar a publicação impede novas adoções por outras contas e preserva as mesas que já têm a cópia. A visibilidade do sistema é independente da visibilidade da mesa.
- As capas de sistemas usam Cloudflare R2. A API autoriza a leitura conforme a visibilidade do sistema e usa a versão publicada para servir a capa do catálogo.
- Qualquer mestre pode adaptar um sistema publicado para a própria mesa. A republicação de adaptações derivadas de outros criadores continua sujeita à política de autoria. O fluxo de republicação entra após definir essa política.

## Fichas de personagem

O jogador com vínculo ativo e elegível pode abrir o modelo da mesa, dar um nome ao personagem e preencher os campos. Na listagem, o mestre consegue identificar jogadores que ainda estão sem ficha. A proposta inicial é uma ficha ativa por jogador em cada mesa. A API valida os valores pelos tipos do modelo atual e deriva o dono da conta autenticada.

| Ação | Mestre da mesa | Jogador com vínculo ativo e elegível |
| --- | --- | --- |
| Editar o modelo da mesa | Sim | Consulta o modelo ativo |
| Criar e preencher os campos iniciais | Consulta as fichas criadas | Cria e preenche a própria ficha |
| Ver ficha, inventário e alterações | Todas as fichas da mesa | A própria ficha |
| Editar valores de campos ativos após a criação | Todas as fichas da mesa, conforme a proposta inicial | A própria ficha, conforme a proposta inicial |
| Ajustar recursos marcados no modelo | Todas as fichas da mesa | A própria ficha |
| Adicionar, remover e ajustar quantidade de itens | Todas as fichas da mesa | Permissão de edição a definir |

Se o jogador perder o vínculo ou deixar de ser elegível, perde o acesso à ficha na mesa. A ficha e o histórico continuam disponíveis ao mestre. A proposta é começar com edição dos campos ativos pelo mestre e pelo dono da ficha. Permissões de edição por campo podem ser adicionadas quando uma mesa precisar manter certos valores sob controle exclusivo do mestre.

### Recursos e inventário durante a sessão

- O mestre marca qualquer campo numérico como recurso com ajuste rápido. Pode usar um máximo fixo ou vincular outro campo numérico ativo na mesma ficha. PV, Sanidade, PM e recursos personalizados seguem o mesmo contrato, inclusive quando exibidos como barra ou slider.
- Mestre e dono da ficha podem definir o atual ou enviar um incremento ou decréscimo. A proposta é exigir um valor inicial para ajustes relativos em campos vazios e usar o máximo como referência de exibição até decidir limites por campo.
- O inventário tem itens por ficha, com ID, nome, quantidade inteira positiva e descrição opcional. O mestre pode cadastrar, baixar unidades ou remover a entrada. Uma baixa para zero retira o item da lista. Itens com o mesmo nome podem ser mantidos separados.
- Cada alteração de recurso ou inventário grava autor, horário, alvo e valores anterior e novo na mesma transação da atualização. Ajustes relativos usam o valor atual lido pela transação. Para envios repetidos após falha de rede, a proposta é usar um ID de operação por alteração para evitar aplicar um incremento duas vezes.

## Contrato proposto do backend

| Área | Rotas e persistência |
| --- | --- |
| Sistemas | Módulo `sistemas` com controller e service. `POST /sistemas`, `GET /sistemas?scope=mine\|community\|presets`, `GET /sistemas/:id`, `PATCH /sistemas/:id`, `POST /sistemas/:id/publicacao` e `DELETE /sistemas/:id/publicacao`. Firestore guarda rascunho e versão publicada com autorização independente. |
| Adoção na mesa | `POST /mesas` continua aceitando o modelo enviado diretamente e passa a aceitar a seleção de uma origem da biblioteca. O backend resolve o acesso e a revisão da origem, registra os créditos e persiste a cópia. `PUT /mesas/:id/sistema` continua responsável pelas alterações da mesa. |
| Fichas | Módulo `fichas` com rotas em `/mesas/:id/fichas`. Criar, listar e consultar fichas com autorização por mesa e conta. Guardar fichas em subcoleção com identidade própria e garantir a unicidade de fichas ativas por jogador conforme a regra escolhida. |
| Sessão | Rotas dedicadas para ajuste de recursos por ID de campo, edição de itens e consulta paginada do histórico. `MesasService` e `FichasService` compartilham as regras de acesso e o schema de modelo com `SistemasService`. |

O backend preserva as mesas existentes que têm `system` embutido e ainda não têm referência a um sistema de biblioteca. Elas são tratadas como modelos próprios, com a opção de salvá-los na biblioteca depois. O filtro atual por nome continua funcionando. A seleção no formulário de criação usa a identidade do preset ou modelo publicado, para distinguir sistemas homônimos.

## Sequência de implementação com TDD

1. **Schema compartilhado e compatibilidade.** Extrair a validação usada por Mesas. Testar que o payload atual continua criando mesas, IDs duplicados são rejeitados, opções têm IDs estáveis e recursos aceitam máximo fixo ou referência a outro campo numérico ativo.
2. **Biblioteca, publicação e presets.** Testar autoria, acesso privado, edição com revisão, publicação explícita, retirada, créditos e autorização da capa. Validar primeiro com modelos próprios e adicionar presets à medida que suas specs estiverem prontas.
3. **Adoção na mesa.** Testar presets, sistema próprio e sistema publicado, incluindo escolha de uma versão, adaptação antes de salvar e salvamento do modelo da mesa na biblioteca. Confirmar que atualizar ou retirar a origem preserva os dados da campanha.
4. **Criação, consulta e evolução das fichas.** Testar vínculo ativo, autorização por pessoa, valores por tipo, padrões, campos novos ou arquivados e a regra de quantidade por jogador. Cobrir duas tentativas simultâneas de criação.
5. **Recursos, inventário e histórico.** Testar ajustes por mestre e jogador, atualizações concorrentes, repetição de operação, remoção de item e a gravação conjunta do histórico. Com esses contratos, integrar o seletor de sistemas, editor de ficha e ações da sessão no frontend.

## Cenários de aceite

1. O mestre cria um sistema privado e o reutiliza em duas mesas. Alterar os campos de uma mesa preserva o modelo salvo e a estrutura da outra.
2. Ao adaptar Ordem Paranormal, o crédito aparece na biblioteca e permanece após remover campos. O catálogo mostra apenas a versão que o autor publicou, com seu `@` e os créditos de origem.
3. Uma campanha usa uma versão publicada. O autor a atualiza e a retira do catálogo. A ficha da campanha continua baseada na versão que a mesa escolheu.
4. O mestre renomeia **Sanidade** após uma ficha ter valor 12, acrescenta um campo e arquiva outro. O valor 12 é preservado, o novo campo aparece vazio naquela ficha e o arquivado mantém o valor salvo.
5. O mestre subtrai 4 PV de uma ficha com 18, o jogador ajusta PM na própria ficha e as duas ações aparecem no histórico. Outra conta fica sem acesso a esses ajustes.
6. O mestre adiciona duas tochas e consome as duas em operações sucessivas. O inventário fica sem a entrada e o histórico mostra as duas baixas.
7. O mestre cria Mana como recurso com máximo vindo de outro campo e Sanidade com máximo fixo. O ajuste do slider e a edição numérica gravam no mesmo campo, e renomear Mana preserva o valor atual.

## Decisões para revisar

- Quantas fichas ativas um jogador pode ter na mesma mesa. O rascunho propõe uma.
- Se a primeira versão precisa de campos editáveis exclusivamente pelo mestre e se o jogador pode editar o inventário.
- Se cada recurso pode definir limites próprios, incluindo negativos, máximo e comportamento ao ultrapassar esses valores.
- Se o jogador pode criar campos ou seções exclusivos da própria ficha. A proposta inicial é o mestre editar o modelo da mesa e o jogador preencher valores e, quando habilitado, adicionar entradas nos grupos repetíveis.
- Como autorizar a republicação de uma adaptação e quais edições e campos entram em cada preset oficial do catálogo.
