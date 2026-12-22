# D&D 2024 — criação de ficha e requisitos do preset

Pesquisa para o primeiro preset da [spec de Fichas e Sistemas Modulares](2026-12-21-fichas-sistemas-modulares-design.md). A referência de jogo é o **Player’s Handbook de 2024**, também identificado como 5.5e no D&D Beyond. O recorte de criação é um personagem de nível 1 com uma classe. A ficha já prevê campos para progressão e ficha importada de nível superior. Nomes em português neste documento são rótulos de trabalho. [Índice do Player’s Handbook](https://www.dndbeyond.com/sources/dnd/phb-2024) · [D&D Beyond sobre a edição de 2024](https://www.dndbeyond.com/posts/1745-whats-new-in-the-2024-players-handbook).

## Fluxo de criação

| Etapa | Escolhas e dados que o app guarda |
| --- | --- |
| 1. Classe | Classe inicial, nível, dado de vida, proficiências em resistências e escolhas de perícias. Guardar escolhas de ferramentas, instrumentos e características iniciais que a classe oferece. |
| 2. Origem | Antecedente, espécie, escolhas de linhagem ou tamanho quando aplicáveis e idiomas. A base é Comum e dois idiomas da lista comum, além dos concedidos por outras escolhas. Registrar o talento de origem, perícias, ferramenta e equipamento do antecedente. |
| 3. Atributos | Atribuir os seis valores por matriz padrão (15, 14, 13, 12, 10, 8), compra de 27 pontos ou seis rolagens de 4d6 com descarte do menor em cada uma. O mestre define o método usado. Depois, entre os três atributos do antecedente, aplicar `+2/+1` em dois diferentes ou `+1/+1/+1`. Esses ajustes têm teto 20. |
| 4. Identidade | Nome, alinhamento, aparência e história. Guardar identidade da ficha separada dos IDs de classe, espécie e antecedente. |
| 5. Ficha pronta | Registrar valor e modificador de cada atributo, resistências, bônus de proficiência, totais de perícia, CA, PV, iniciativa, deslocamento, tamanho, percepção passiva e recursos. Escolher os pacotes de equipamento ou as opções em dinheiro da classe e do antecedente. Preencher ataques, magias e talentos conforme as escolhas. |

Fonte [criação de personagem e progressão, D&D Beyond](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).

Na compra de pontos, os valores pré-antecedente de `8, 9, 10, 11, 12, 13, 14, 15` custam `0, 1, 2, 3, 4, 5, 7, 9`, respectivamente. Os alinhamentos combinam leal, neutro ou caótico com bom, neutro ou mau. O idioma base é Comum. A lista de referência de idiomas comuns também inclui língua de sinais comum, Anão, Dracônico, Élfico, Gigante, Gnômico, Goblin, Halfling e Orc. Guardar outros idiomas concedidos separadamente das duas escolhas de criação. [Atributos, alinhamento e idiomas](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).

## Atributos, resistências e as 18 perícias

| Atributo | Perícias associadas por padrão |
| --- | --- |
| Força (`str`) | Atletismo |
| Destreza (`dex`) | Acrobacia, Furtividade, Prestidigitação (*Sleight of Hand*) |
| Constituição (`con`) | Nenhuma perícia padrão. Tem teste de resistência próprio. |
| Inteligência (`int`) | Arcanismo, História, Investigação, Natureza, Religião |
| Sabedoria (`wis`) | Adestrar Animais, Intuição, Medicina, Percepção, Sobrevivência |
| Carisma (`cha`) | Atuação, Enganação, Intimidação, Persuasão |

Cada **atributo** tem valor e modificador. Cada **resistência** tem um atributo, indicação de proficiência e total. Cada **perícia** tem atributo padrão, grau de proficiência e total. Guardar a origem de cada concessão ajuda a revisar escolhas de classe e antecedente. Proficiência em ferramenta, arma, armadura e idioma ganha campos próprios. Um mestre pode pedir uma perícia com outro atributo numa situação específica, mantendo a associação padrão na ficha. [Perícias, proficiência e resistências](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game).

## As 12 classes e suas escolhas de perícia no nível 1

| Classe | Atributo principal | Dado de vida | Resistências proficientes | Escolhas de perícia da classe |
| --- | --- | --- | --- | --- |
| Bárbaro | For | d12 | For, Con | 2 entre Adestrar Animais, Atletismo, Intimidação, Natureza, Percepção, Sobrevivência |
| Bardo | Car | d8 | Des, Car | 3 de quaisquer perícias |
| Clérigo | Sab | d8 | Sab, Car | 2 entre História, Intuição, Medicina, Persuasão, Religião |
| Druida | Sab | d8 | Int, Sab | 2 entre Arcanismo, Adestrar Animais, Intuição, Medicina, Natureza, Percepção, Religião, Sobrevivência |
| Guerreiro | For ou Des | d10 | For, Con | 2 entre Acrobacia, Adestrar Animais, Atletismo, História, Intuição, Intimidação, Persuasão, Percepção, Sobrevivência |
| Monge | Des e Sab | d8 | For, Des | 2 entre Acrobacia, Atletismo, História, Intuição, Religião, Furtividade |
| Paladino | For e Car | d10 | Sab, Car | 2 entre Atletismo, Intuição, Intimidação, Medicina, Persuasão, Religião |
| Patrulheiro (*Ranger*) | Des e Sab | d10 | For, Des | 3 entre Adestrar Animais, Atletismo, Intuição, Investigação, Natureza, Percepção, Furtividade, Sobrevivência |
| Ladino | Des | d8 | Des, Int | 4 entre Acrobacia, Atletismo, Enganação, Intuição, Intimidação, Investigação, Percepção, Persuasão, Prestidigitação, Furtividade |
| Feiticeiro | Car | d6 | Con, Car | 2 entre Arcanismo, Enganação, Intuição, Intimidação, Persuasão, Religião |
| Bruxo | Car | d8 | Sab, Car | 2 entre Arcanismo, Enganação, História, Intimidação, Investigação, Natureza, Religião |
| Mago | Int | d6 | Int, Sab | 2 entre Arcanismo, História, Intuição, Investigação, Medicina, Natureza, Religião |

Fonte [Classes e tabelas de traços básicos](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes).

### Treinamentos e habilidades iniciais que mudam a ficha

As proficiências abaixo são as da classe inicial. O antecedente, a espécie e características selecionadas podem adicionar outras. Para o nível 1, os usos da tabela são valores iniciais de referência.

| Classe | Armas, armaduras e ferramentas | Características para registrar no nível 1 |
| --- | --- | --- |
| Bárbaro | Armas simples e marciais, armaduras leves e médias, escudos | Fúria (2 usos), Defesa sem Armadura e maestria em 2 tipos de arma |
| Bardo | Armas simples, armadura leve, escolha de 3 instrumentos musicais | Inspiração de Bardo (d6, usos ligados ao modificador de Carisma com mínimo de 1) e conjuração |
| Clérigo | Armas simples, armaduras leves e médias, escudos | Conjuração e escolha de Ordem Divina. Protetor acrescenta armas marciais e armadura pesada. Taumaturgo oferece um truque extra e um bônus específico de perícia. |
| Druida | Armas simples, armadura leve, escudos, kit de herbalismo | Conjuração, idioma druídico, Falar com Animais sempre preparada e escolha de Ordem Primal. Guardião acrescenta armas marciais e armadura média. A outra opção concede um truque extra e um bônus específico de perícia. |
| Guerreiro | Armas simples e marciais, armaduras de todos os grupos, escudos | Talento de Estilo de Luta, Retomar o Fôlego (2 usos) e maestria em 3 tipos de arma |
| Monge | Armas simples e armas marciais leves, escolha de uma ferramenta de artesão ou instrumento | Artes Marciais (d6) e Defesa sem Armadura. Pontos de Foco entram no nível 2. |
| Paladino | Armas simples e marciais, armaduras de todos os grupos, escudos | Imposição das Mãos (reserva de 5 PV), conjuração e maestria em 2 tipos de arma |
| Patrulheiro | Armas simples e marciais, armaduras leves e médias, escudos | Conjuração, Marca do Caçador sempre preparada com 2 usos sem gastar espaço e maestria em 2 tipos de arma |
| Ladino | Armas simples e armas marciais leves ou de acuidade, armadura leve, ferramentas de ladrão | Especialização em 2 perícias proficientes, Ataque Furtivo (1d6), Gíria de Ladrão e mais um idioma, maestria em 2 tipos de arma |
| Feiticeiro | Armas simples | Conjuração e Feitiçaria Inata (2 usos) |
| Bruxo | Armas simples, armadura leve | Uma Invocação Mística no nível 1 e Magia de Pacto. O patrono é a subclasse do nível 3. |
| Mago | Armas simples | Conjuração com grimório, rituais do grimório e Recuperação Arcana |

Fonte [D&D Beyond, características, proficiências e equipamentos de classe](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes). Os pacotes iniciais estão nas tabelas de traços de cada classe.

### As 48 subclasses do livro

As 12 classes do livro escolhem subclasse no **nível 3 de classe**. Estes nomes em inglês facilitam localizar as entradas na fonte. A ficha de nível 1 pode guardar a intenção em notas se a mesa quiser planejar a progressão.

| Classe | Subclasses do Player’s Handbook |
| --- | --- |
| Bárbaro | Berserker, Wild Heart, World Tree, Zealot |
| Bardo | Dance, Glamour, Lore, Valor |
| Clérigo | Life, Light, Trickery, War |
| Druida | Land, Moon, Sea, Stars |
| Guerreiro | Battle Master, Champion, Eldritch Knight, Psi Warrior |
| Monge | Mercy, Shadow, Elements, Open Hand |
| Paladino | Devotion, Glory, Ancients, Vengeance |
| Patrulheiro | Beast Master, Fey Wanderer, Gloom Stalker, Hunter |
| Ladino | Arcane Trickster, Assassin, Soulknife, Thief |
| Feiticeiro | Aberrant, Clockwork, Draconic, Wild Magic |
| Bruxo | Archfey, Celestial, Fiend, Great Old One |
| Mago | Abjurer, Diviner, Evoker, Illusionist |

Fontes [lista de mudanças por classe e subclasse](https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024) · [tabelas de progressão por classe](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes).

## Os 16 antecedentes e as 10 espécies

### Antecedentes

Cada antecedente traz três atributos elegíveis para os aumentos, duas perícias, uma ferramenta, um talento de origem e a escolha de equipamento inicial. Esta tabela é referência do livro completo. Os pacotes com itens, quantidades e moedas estão no guia abaixo.

| Antecedente | Atributos | Perícias | Ferramenta | Talento de origem |
| --- | --- | --- | --- | --- |
| Acólito | Int, Sab, Car | Intuição, Religião | Caligrafia | Magic Initiate (Cleric) |
| Artesão | For, Des, Int | Investigação, Persuasão | Uma ferramenta de artesão à escolha | Crafter |
| Charlatão | Des, Con, Car | Enganação, Prestidigitação | Kit de falsificação | Skilled |
| Criminoso | Des, Con, Int | Prestidigitação, Furtividade | Ferramentas de ladrão | Alert |
| Artista (*Entertainer*) | For, Des, Car | Acrobacia, Atuação | Um instrumento musical à escolha | Musician |
| Fazendeiro | For, Con, Sab | Adestrar Animais, Natureza | Carpintaria | Tough |
| Guarda | For, Int, Sab | Atletismo, Percepção | Um jogo à escolha | Alert |
| Guia | Des, Con, Sab | Furtividade, Sobrevivência | Cartografia | Magic Initiate (Druid) |
| Eremita | Con, Sab, Car | Medicina, Religião | Herbalismo | Healer |
| Mercador | Con, Int, Car | Adestrar Animais, Persuasão | Navegação | Lucky |
| Nobre | For, Int, Car | História, Persuasão | Um jogo à escolha | Skilled |
| Sábio | Con, Int, Sab | Arcanismo, História | Caligrafia | Magic Initiate (Wizard) |
| Marinheiro | For, Des, Sab | Acrobacia, Percepção | Navegação | Tavern Brawler |
| Escriba | Des, Int, Sab | Investigação, Percepção | Caligrafia | Skilled |
| Soldado | For, Des, Con | Atletismo, Intimidação | Um jogo à escolha | Savage Attacker |
| Andarilho (*Wayfarer*) | Des, Sab, Car | Intuição, Furtividade | Ferramentas de ladrão | Lucky |

Fontes [Wizards, antecedentes e talentos](https://www.dndbeyond.com/posts/1785-the-backgrounds-and-origin-feats-in-the-2024) · [Roll20, matriz de antecedentes e equipamentos](https://pages.roll20.net/dnd/2024-backgrounds). No recorte distribuível do SRD 5.2.1, os quatro antecedentes são Acólito, Criminoso, Sábio e Soldado. [SRD 5.2.1](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf).

### Espécies

**Aasimar, Anão, Draconato, Elfo, Gnomo, Golias, Halfling, Humano, Orc e Tiefling**. Para cada espécie, guardar tipo de criatura, tamanho, deslocamento, sentidos e características com seus níveis de liberação. Algumas pedem outra escolha, como ascendência para draconatos ou golias, linhagem para elfos, gnomos e tieflings ou opções de tamanho. Humanos podem ganhar uma perícia e outro talento de origem. Das dez espécies do livro, nove estão nas regras básicas e no SRD. [Wizards, as dez espécies](https://www.dndbeyond.com/posts/1783-the-10-species-in-the-2024-players-handbook) · [Origens nas regras básicas](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins) · [Escopo do SRD](https://www.dndbeyond.com/srd).

## Magias, talentos, equipamento e progressão

### Magia inicial por classe

| Classe | Atributo de magia | Truques | Magias de 1º círculo inicialmente preparadas pela classe | Espaços de 1º círculo |
| --- | --- | --- | --- | --- |
| Bardo | Car | 2 | 4 | 2 comuns |
| Clérigo | Sab | 3 | 4 | 2 comuns |
| Druida | Sab | 2 | 4 | 2 comuns |
| Paladino | Car | 0 | 2 | 2 comuns |
| Patrulheiro | Sab | 0 | 2 | 2 comuns |
| Feiticeiro | Car | 4 | 2 | 2 comuns |
| Bruxo | Car | 2 | 2 | 1 de Pacto |
| Mago | Int | 3 | 4 selecionadas das 6 iniciais do grimório | 2 comuns |

Os números são da classe, antes de adicionar talentos, espécie ou características que concedem magias extras. Bárbaro, Guerreiro, Monge e Ladino não ganham conjuração pela classe no nível 1. Uma espécie ou talento ainda pode conceder magia a esses personagens. O Bruxo recupera seus espaços de Pacto com descanso curto ou longo. O Mago mantém as magias do grimório separadas da seleção preparada e pode usar rituais elegíveis do grimório. [Classes e listas de magias por classe](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes) · [Regras de magia](https://www.dndbeyond.com/sources/dnd/br-2024/spells).

**Campos da lista de magias.** Nome ou ID do catálogo, círculo (0 para truque), fonte, atributo de conjuração, estado de preparação, ritual, concentração, componentes, alcance, duração, tempo de conjuração e usos sem gastar espaço quando existirem. Uma magia pode estar sempre preparada por uma fonte e usar seu próprio contador. Os espaços comuns ficam separados por círculo. Os espaços de Pacto têm contador e círculo próprios.

**Talentos.** Os quatro grupos de 2024 são Origem, Gerais, Estilo de Luta e Dádivas Épicas. O catálogo de referência tem 75 talentos, incluindo dez de origem listados na tabela de antecedentes. Para a criação inicial, registrar talento de origem, fonte e escolhas internas. Por exemplo, Iniciado em Magia pede seleção de magias. Os talentos que surgem durante a progressão precisam de nível ou pré-requisito e das escolhas feitas. [Talentos nas regras básicas](https://www.dndbeyond.com/sources/dnd/br-2024/feats) · [Mudanças e escopo do livro](https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024).

**Equipamento.** Guardar item, quantidade, equipado, categoria, moedas e, quando relevante, valor e peso. Armadura e escudo precisam de campos para CA. A lista de ataques registra arma ou magia, bônus de ataque ou CD, dados de dano, tipo de dano e notas. A escolha de maestria é ligada ao tipo de arma. As oito propriedades de referência são *Cleave*, *Graze*, *Nick*, *Push*, *Sap*, *Slow*, *Topple* e *Vex*. [Equipamento e maestrias](https://www.dndbeyond.com/sources/dnd/br-2024/equipment) · [Notas da edição de 2024](https://www.dndbeyond.com/posts/1810-updates-in-the-players-handbook-2024).

**Progressão.** Guardar nível total, experiência quando usada, níveis por classe, subclasse, dados de vida por tipo, talentos adquiridos e recursos ganhos com o nível. O bônus de proficiência acompanha o nível total. Características de classe e subclasse acompanham o nível daquela classe. O fluxo guiado de progressão, as regras de multiclasse e o cálculo combinado de espaços ficam para uma etapa posterior. [Progressão e multiclasse](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character).

## Como montar a ficha com os componentes do app

| Seção | Campos e componentes |
| --- | --- |
| Identidade | Nome, espécie, linhagem opcional, antecedente, classe, subclasse, nível, XP, alinhamento, aparência e história. |
| Atributos | Seis linhas fixas com valor, modificador, proficiência e total de resistência. |
| Perícias e proficiências | Dezoito linhas fixas com grau e total. Listas de idiomas, ferramentas, armas e armaduras. |
| Combate | CA, escudo, iniciativa, tamanho, deslocamentos e percepção passiva. Lista de ataques com origem, bônus ou CD e dano. |
| Recursos | PV atual/máximo, PV temporários separados, dados de vida gastos/máximo, sucessos e falhas contra a morte em dois contadores de 0 a 3 e inspiração heroica como caixa de seleção. Usos de características podem ter escala fixa ou vinculada a outro campo. |
| Características | Listas distintas ou entradas categorizadas para características de classe, traços de espécie e talentos. Cada entrada pode guardar fonte, nível e notas próprias do jogador. |
| Magias | Lista com filtros por círculo e estado, seleção de preparação e contadores de espaços. Grimório e Pacto são configurações independentes do modelo. |
| Inventário | Itens, quantidade, moedas, equipamento ativo e anotações. |

Referências para a cobertura de campos [ficha de personagem de 2024](https://www.dndbeyond.com/resources/1779-d-d-character-sheets) · [preenchimento da ficha](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character). Os componentes podem seguir o design próprio do app.

### Valores de referência para revisar a ficha

- Modificador de atributo = `floor((valor − 10) / 2)`. Proficiência no nível 1 = `+2`. Uma perícia sem proficiência usa o modificador do atributo. Proficiência soma o bônus e Especialização soma o dobro do bônus. Recursos como Versatilidade do Bardo pedem a possibilidade de representar meia proficiência.
- PV máximo no nível 1 = face máxima do dado de vida da classe + modificador de Constituição, antes de bônus adicionais. Percepção passiva = `10 + total de Percepção`. Iniciativa começa no modificador de Destreza. CA depende da armadura, do escudo e das características do personagem.
- Ataque mágico = modificador de conjuração + proficiência. CD de magia = `8 + modificador de conjuração + proficiência`. O atributo pode depender da fonte da magia.

Fontes [preenchimento da ficha](https://www.dndbeyond.com/sources/dnd/br-2024/creating-a-character) · [proficiência](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game) · [conjuração](https://www.dndbeyond.com/sources/dnd/br-2024/spells). Estes cálculos servem para verificar o preenchimento manual na primeira versão.

## Recorte para implementar o primeiro preset

1. **Ficha manual jogável.** Registrar as seis habilidades, 18 perícias, resistências, identidade, recursos, proficiências, listas e inventário. Permitir personalização por mesa. Usar os 12 perfis de classe como casos de teste e manter valores derivados editáveis.
2. **Catálogos com proveniência.** Identificar edição e fonte em cada entrada. Para distribuição com regras prontas, usar o conteúdo coberto pelo **SRD 5.2.1**, com a atribuição indicada no próprio documento. A pesquisa mapeia o livro completo para mostrar o que a estrutura precisa suportar, incluindo opções que podem ser cadastradas manualmente em uma mesa. Expansões e conteúdo de 2014 têm revisões próprias. [SRD e escopo da licença](https://www.dndbeyond.com/srd) · [FAQ para criadores](https://www.dndbeyond.com/creator-faq).
3. **Validação de ponta a ponta.** Criar um Guerreiro com armadura e maestria, um Ladino com Especialização, um Paladino com espaços e reserva de cura, um Bruxo com espaço de Pacto e um Mago com grimório e preparação. Confirmar que adicionar um recurso personalizado ou mudar a estrutura da mesa preserva os valores gravados.
4. **Assistente opcional.** Depois da ficha manual, inserir escolha guiada com as regras de atributo e proficiência, catálogos pesquisáveis de equipamento, talentos e magias, e revisão dos valores derivados. Usar os catálogos oficiais para consulta do livro completo e o SRD para decidir o conteúdo da distribuição. [Catálogo de magias](https://www.dndbeyond.com/spells) · [Catálogo de talentos](https://www.dndbeyond.com/feats) · [Equipamento](https://www.dndbeyond.com/sources/dnd/br-2024/equipment).
