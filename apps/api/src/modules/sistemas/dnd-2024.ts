import { systemSchema, type SheetField, type SheetSystem } from "./sistemas.schema";

const abilities = [
  { id: "str", name: "Força" }, { id: "dex", name: "Destreza" }, { id: "con", name: "Constituição" },
  { id: "int", name: "Inteligência" }, { id: "wis", name: "Sabedoria" }, { id: "cha", name: "Carisma" },
];

const skills = [
  { id: "athletics", name: "Atletismo", abilityId: "str" },
  { id: "acrobatics", name: "Acrobacia", abilityId: "dex" },
  { id: "stealth", name: "Furtividade", abilityId: "dex" },
  { id: "sleight-of-hand", name: "Prestidigitação", abilityId: "dex" },
  { id: "arcana", name: "Arcanismo", abilityId: "int" },
  { id: "history", name: "História", abilityId: "int" },
  { id: "investigation", name: "Investigação", abilityId: "int" },
  { id: "nature", name: "Natureza", abilityId: "int" },
  { id: "religion", name: "Religião", abilityId: "int" },
  { id: "animal-handling", name: "Adestrar Animais", abilityId: "wis" },
  { id: "insight", name: "Intuição", abilityId: "wis" },
  { id: "medicine", name: "Medicina", abilityId: "wis" },
  { id: "perception", name: "Percepção", abilityId: "wis" },
  { id: "survival", name: "Sobrevivência", abilityId: "wis" },
  { id: "performance", name: "Atuação", abilityId: "cha" },
  { id: "deception", name: "Enganação", abilityId: "cha" },
  { id: "intimidation", name: "Intimidação", abilityId: "cha" },
  { id: "persuasion", name: "Persuasão", abilityId: "cha" },
];

const classes = [
  { id: "barbarian", name: "Bárbaro", hitDie: 12, saves: ["str", "con"], skillChoices: { count: 2, from: ["animal-handling", "athletics", "intimidation", "nature", "perception", "survival"] } },
  { id: "bard", name: "Bardo", hitDie: 8, saves: ["dex", "cha"], skillChoices: { count: 3, from: skills.map(({ id }) => id) } },
  { id: "cleric", name: "Clérigo", hitDie: 8, saves: ["wis", "cha"], skillChoices: { count: 2, from: ["history", "insight", "medicine", "persuasion", "religion"] } },
  { id: "druid", name: "Druida", hitDie: 8, saves: ["int", "wis"], skillChoices: { count: 2, from: ["arcana", "animal-handling", "insight", "medicine", "nature", "perception", "religion", "survival"] } },
  { id: "fighter", name: "Guerreiro", hitDie: 10, saves: ["str", "con"], skillChoices: { count: 2, from: ["acrobatics", "animal-handling", "athletics", "history", "insight", "intimidation", "persuasion", "perception", "survival"] } },
  { id: "monk", name: "Monge", hitDie: 8, saves: ["str", "dex"], skillChoices: { count: 2, from: ["acrobatics", "athletics", "history", "insight", "religion", "stealth"] } },
  { id: "paladin", name: "Paladino", hitDie: 10, saves: ["wis", "cha"], skillChoices: { count: 2, from: ["athletics", "insight", "intimidation", "medicine", "persuasion", "religion"] } },
  { id: "ranger", name: "Patrulheiro", hitDie: 10, saves: ["str", "dex"], skillChoices: { count: 3, from: ["animal-handling", "athletics", "insight", "investigation", "nature", "perception", "stealth", "survival"] } },
  { id: "rogue", name: "Ladino", hitDie: 8, saves: ["dex", "int"], skillChoices: { count: 4, from: ["acrobatics", "athletics", "deception", "insight", "intimidation", "investigation", "perception", "persuasion", "sleight-of-hand", "stealth"] } },
  { id: "sorcerer", name: "Feiticeiro", hitDie: 6, saves: ["con", "cha"], skillChoices: { count: 2, from: ["arcana", "deception", "insight", "intimidation", "persuasion", "religion"] } },
  { id: "warlock", name: "Bruxo", hitDie: 8, saves: ["wis", "cha"], skillChoices: { count: 2, from: ["arcana", "deception", "history", "intimidation", "investigation", "nature", "religion"] } },
  { id: "wizard", name: "Mago", hitDie: 6, saves: ["int", "wis"], skillChoices: { count: 2, from: ["arcana", "history", "insight", "investigation", "medicine", "nature", "religion"] } },
];

const backgrounds = [
  { id: "acolyte", name: "Acólito", abilities: ["int", "wis", "cha"], skills: ["insight", "religion"] },
  { id: "criminal", name: "Criminoso", abilities: ["dex", "con", "int"], skills: ["sleight-of-hand", "stealth"] },
  { id: "sage", name: "Sábio", abilities: ["con", "int", "wis"], skills: ["arcana", "history"] },
  { id: "soldier", name: "Soldado", abilities: ["str", "dex", "con"], skills: ["athletics", "intimidation"] },
];

const species = [
  { id: "dragonborn", name: "Draconato" }, { id: "dwarf", name: "Anão" }, { id: "elf", name: "Elfo" },
  { id: "gnome", name: "Gnomo" }, { id: "goliath", name: "Golias" }, { id: "halfling", name: "Halfling" },
  { id: "human", name: "Humano" }, { id: "orc", name: "Orc" }, { id: "tiefling", name: "Tiefling" },
];

const proficiencies = [
  { id: "none", name: "Sem proficiência" }, { id: "half", name: "Meia proficiência" },
  { id: "trained", name: "Proficiente" }, { id: "expertise", name: "Especialização" },
];

const text = (id: string, name: string, multiline = false) => ({ id, name, type: "text" as const, ...(multiline ? { multiline } : {}) });
const number = (id: string, name: string, defaultValue?: number) => ({ id, name, type: "number" as const, ...(defaultValue === undefined ? {} : { defaultValue }) });
const checkbox = (id: string, name: string) => ({ id, name, type: "checkbox" as const, defaultValue: false });
const select = (id: string, name: string, options: { id: string; name: string }[]) => ({
  id, name, type: "select" as const, options: options.map(({ id, name }) => ({ id, name })),
});

const abilityGroups = abilities.map(({ id, name }) => ({ id, name, fields: [
  number(`${id}-score`, "Valor"), number(`${id}-modifier`, "Modificador"),
  checkbox(`${id}-save-proficient`, "Proficiência na resistência"), number(`${id}-save`, "Resistência"),
] }));
const skillGroups = skills.map(({ id, name }) => ({ id, name, fields: [
  select(`${id}-proficiency`, "Proficiência", proficiencies), number(`${id}-total`, "Total"),
] }));

function groupedSection(id: string, name: string, groups: { id: string; name: string; fields: SheetField[] }[]): SheetSystem["sections"][number] {
  return {
    id, name, fields: groups.flatMap((group) => group.fields),
    rows: groups.map(({ id, name, fields }) => ({ id, name, fieldIds: fields.map((field) => field.id) })),
  };
}

const system = systemSchema.parse({
  name: "D&D 2024",
  sections: [
    { id: "identity", name: "Identidade", fields: [
      select("class", "Classe", classes), select("species", "Espécie", species), select("background", "Antecedente", backgrounds),
      text("subclass", "Subclasse"), text("lineage", "Linhagem"), text("alignment", "Alinhamento"),
      number("level", "Nível", 1), number("xp", "Experiência", 0), text("appearance", "Aparência", true), text("story", "História", true),
    ] },
    groupedSection("abilities", "Atributos e resistências", abilityGroups),
    groupedSection("skills", "Perícias", skillGroups),
    { id: "combat", name: "Combate", fields: [
      number("armor-class", "Classe de Armadura"), checkbox("shield", "Escudo equipado"), number("initiative", "Iniciativa"),
      number("speed", "Deslocamento"), text("size", "Tamanho"), number("passive-perception", "Percepção passiva"),
      number("proficiency-bonus", "Bônus de proficiência", 2), checkbox("heroic-inspiration", "Inspiração heroica"),
    ] },
    { id: "resources", name: "Recursos", fields: [
      { ...number("hp", "PV atuais"), quickAdjust: { minimum: 0, maximumFieldId: "hp-max", display: "slider" } },
      number("hp-max", "PV máximos"), { ...number("temp-hp", "PV temporários", 0), quickAdjust: {} },
      text("hit-die", "Tipo de dado de vida"), number("hit-dice-max", "Dados de vida totais", 1),
      { ...number("hit-dice-spent", "Dados de vida gastos", 0), quickAdjust: { minimum: 0, maximumFieldId: "hit-dice-max" } },
      { ...number("death-saves-success", "Sucessos contra a morte", 0), quickAdjust: { minimum: 0, maximum: 3 } },
      { ...number("death-saves-failure", "Falhas contra a morte", 0), quickAdjust: { minimum: 0, maximum: 3 } },
    ] },
    { id: "training", name: "Idiomas e treinamentos", repeatable: true, fields: [text("training-type", "Categoria"), text("training-name", "Nome")] },
    { id: "attacks", name: "Ataques", repeatable: true, fields: [
      text("attack-name", "Nome"), number("attack-bonus", "Bônus de ataque"), number("attack-dc", "CD"),
      text("attack-damage", "Dano"), text("attack-damage-type", "Tipo de dano"), text("attack-mastery", "Maestria"), text("attack-notes", "Notas"),
    ] },
    { id: "features", name: "Características e talentos", repeatable: true, fields: [
      text("feature-name", "Nome"), text("feature-source", "Fonte"), number("feature-level", "Nível"), text("feature-notes", "Notas", true),
    ] },
    { id: "spells", name: "Magias", repeatable: true, fields: [
      text("spell-name", "Nome"), number("spell-level", "Círculo (0 para truque)"), text("spell-source", "Fonte"),
      select("spell-ability", "Atributo de magia", abilities), checkbox("spell-prepared", "Preparada"),
      checkbox("spell-always-prepared", "Sempre preparada"), checkbox("spell-spellbook", "No grimório"), checkbox("spell-ritual", "Ritual"),
      checkbox("spell-concentration", "Concentração"), text("spell-components", "Componentes"), text("spell-range", "Alcance"),
      text("spell-duration", "Duração"), text("spell-time", "Tempo de conjuração"), text("spell-notes", "Notas", true),
    ] },
    { id: "spell-slots", name: "Espaços de magia", repeatable: true, fields: [
      select("slot-kind", "Tipo", [{ id: "standard", name: "Comum" }, { id: "pact", name: "Pacto" }]),
      number("slot-level", "Círculo"), number("slot-max", "Máximo"),
      { ...number("slot-current", "Disponíveis"), quickAdjust: { minimum: 0, maximumFieldId: "slot-max" } },
    ] },
  ],
});

export const dnd2024 = {
  id: "dnd-2024", name: system.name, revision: 1, edition: "2024",
  description: "Ficha manual para a quinta edição revisada, com atributos, perícias, recursos e listas de personagem.",
  system, catalog: { abilities, skills, classes, backgrounds, species },
  attribution: {
    title: "System Reference Document 5.2.1", author: "Wizards of the Coast LLC", sourceUrl: "https://www.dndbeyond.com/srd",
    license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/legalcode", adapted: true,
  },
  coverImageUrl: "/sistemas/dnd-2024/cover",
};
