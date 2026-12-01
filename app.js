const form = document.querySelector('#search-form');
const input = document.querySelector('#pokemon-search');
const statusBox = document.querySelector('#status');
const card = document.querySelector('#pokemon-card');
const typeNames = { normal:'Normal', fire:'Fogo', water:'Água', electric:'Elétrico', grass:'Planta', ice:'Gelo', fighting:'Lutador', poison:'Veneno', ground:'Terra', flying:'Voador', psychic:'Psíquico', bug:'Inseto', rock:'Pedra', ghost:'Fantasma', dragon:'Dragão', dark:'Noturno', steel:'Aço', fairy:'Fada' };
const cleanText = (value) => value.replace(/-/g, ' ');
const portugueseName = (items) => items?.find((item) => item.language.name === 'pt')?.name;
const portugueseGenus = (items) => items?.find((item) => item.language.name === 'pt')?.genus;
const categoryTranslations = { 'Seed Pokémon':'Pokémon Semente', 'Lizard Pokémon':'Pokémon Lagarto', 'Tiny Turtle Pokémon':'Pokémon Tartaruga Pequena', 'Mouse Pokémon':'Pokémon Rato', 'Balloon Pokémon':'Pokémon Balão', 'Duck Pokémon':'Pokémon Pato', 'Shadow Pokémon':'Pokémon Sombra', 'Evolution Pokémon':'Pokémon Evolução', 'Genetic Pokémon':'Pokémon Genético', 'Sun Pokémon':'Pokémon Sol', 'Diving Pokémon':'Pokémon Mergulho', 'Aura Pokémon':'Pokémon Aura' };
const statNames = { hp:'HP', attack:'Ataque', defense:'Defesa', 'special-attack':'Ataque especial', 'special-defense':'Defesa especial', speed:'Velocidade' };
const fieldNotes = {
  1: 'O Bulbasaur carrega uma semente nas costas. Ela vai crescendo conforme ele aproveita a luz do sol.',
  4: 'A chama na cauda do Charmander acompanha sua energia. É um detalhe que chama atenção logo de cara.',
  7: 'Quando precisa se proteger, o Squirtle se esconde no casco. De lá, também consegue lançar jatos de água.',
  25: 'O Pikachu guarda eletricidade nas bochechas e solta descargas quando precisa se defender.',
  39: 'O Jigglypuff canta tão suavemente que quem escuta pode acabar pegando no sono.',
  54: 'O Psyduck vive com dor de cabeça. Quando ela aperta, seus poderes psíquicos aparecem com mais força.',
  94: 'O Gengar gosta de lugares escuros e pode surgir de repente, saindo das sombras.',
  133: 'O Eevee pode evoluir de várias maneiras. O caminho depende das condições ao redor dele.',
  150: 'O Mewtwo tem poderes psíquicos impressionantes e costuma preferir ficar na dele.',
  196: 'O Espeon percebe mudanças ao redor e concentra sua energia psíquica na joia da testa.',
  249: 'O Lugia vive longe das cidades. Seus movimentos são tão fortes que podem agitar o mar e o vento.',
  448: 'O Lucario sente a aura ao redor para perceber a presença e os movimentos de outros seres.'
};
const fallbackDescription = (pokemon, speciesName) => {
  const types = pokemon.types.map(({ type }) => typeNames[type.name] || type.name).join(' e ');
  return `${speciesName} é do tipo ${types}. Ele mede ${(pokemon.height / 10).toFixed(1)} m e pesa ${(pokemon.weight / 10).toFixed(1)} kg.`;
};

async function searchPokemon(query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return;
  card.hidden = true;
  statusBox.className = 'status loading';
  statusBox.textContent = `Procurando ${normalized} na PokéAPI…`;
  try {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(normalized)}`);
    if (!response.ok) {
      if (response.status === 404) throw new Error('Não encontramos esse Pokémon. Confira o nome ou número e tente novamente.');
      throw new Error('A PokéAPI não respondeu como esperado. Tente novamente em instantes.');
    }
    const pokemon = await response.json();
    let flavor = '';
    let speciesName = cleanText(pokemon.name);
    let category = '';
    let localizedAbilities = {};
    const [speciesResult, ...abilityResults] = await Promise.allSettled([
      fetch(pokemon.species.url).then((result) => result.ok ? result.json() : Promise.reject()),
      ...pokemon.abilities.map(({ ability }) => fetch(ability.url).then((result) => result.ok ? result.json() : Promise.reject()))
    ]);
    if (speciesResult.status === 'fulfilled') {
      const species = speciesResult.value;
      speciesName = portugueseName(species.names) || speciesName;
      const englishCategory = species.genera?.find((item) => item.language.name === 'en')?.genus;
      category = portugueseGenus(species.genera) || categoryTranslations[englishCategory] || englishCategory || '';
      const entry = species.flavor_text_entries.find((item) => item.language.name === 'pt');
      if (entry) flavor = entry.flavor_text.replace(/[\n\f]/g, ' ').replace(/\s+/g, ' ');
    }
    pokemon.abilities.forEach(({ ability }, index) => {
      const result = abilityResults[index];
      const names = result?.status === 'fulfilled' ? result.value.names : [];
      localizedAbilities[ability.name] = portugueseName(names) || cleanText(ability.name);
    });
    flavor = fieldNotes[pokemon.id] || flavor || fallbackDescription(pokemon, speciesName);
    renderPokemon(pokemon, flavor, speciesName, localizedAbilities, category);
  } catch (error) {
    statusBox.className = 'status error';
    statusBox.textContent = error instanceof TypeError ? 'Não foi possível conectar. Verifique sua internet e tente de novo.' : error.message;
  }
}

function renderPokemon(pokemon, flavor, speciesName, localizedAbilities, category) {
  const image = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
  document.querySelector('#pokemon-image').src = image || '';
  document.querySelector('#pokemon-image').alt = image ? `Ilustração de ${speciesName}` : 'Imagem indisponível';
  document.querySelector('#pokemon-name').textContent = speciesName;
  document.querySelector('#number-badge').textContent = `#${String(pokemon.id).padStart(3, '0')}`;
  document.querySelector('#record-number').textContent = String(pokemon.id).padStart(3, '0');
  document.querySelector('#art-number').textContent = String(pokemon.id).padStart(3, '0');
  document.querySelector('#pokemon-flavor').textContent = flavor;
  document.querySelector('#pokemon-category').textContent = category || '—';
  document.querySelector('#pokemon-height').textContent = `${(pokemon.height / 10).toFixed(1)} m`;
  document.querySelector('#pokemon-weight').textContent = `${(pokemon.weight / 10).toFixed(1)} kg`;
  document.querySelector('#pokemon-xp').textContent = pokemon.base_experience ?? '—';
  document.querySelector('#type-list').replaceChildren(...pokemon.types.map(({ type }) => {
    const tag = document.createElement('span'); tag.className = 'type-tag'; tag.textContent = typeNames[type.name] || type.name; return tag;
  }));
  document.querySelector('#stats-list').replaceChildren(...pokemon.stats.map(({ base_stat, stat }) => {
    const row = document.createElement('div'); row.className = 'stat-row'; row.setAttribute('role', 'listitem');
    const label = document.createElement('span'); label.textContent = statNames[stat.name] || cleanText(stat.name);
    const bar = document.createElement('div'); bar.className = 'stat-bar'; bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', label.textContent); bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '255'); bar.setAttribute('aria-valuenow', String(base_stat));
    const fill = document.createElement('span'); fill.style.width = `${Math.min(base_stat / 255 * 100, 100)}%`; bar.append(fill);
    const value = document.createElement('strong'); value.textContent = String(base_stat);
    row.append(label, bar, value); return row;
  }));
  document.querySelector('#ability-list').replaceChildren(...pokemon.abilities.map(({ ability, is_hidden }) => {
    const tag = document.createElement('span'); tag.className = 'ability-tag'; tag.textContent = `${localizedAbilities[ability.name] || cleanText(ability.name)}${is_hidden ? ' (oculta)' : ''}`; return tag;
  }));
  statusBox.className = 'status';
  statusBox.textContent = '';
  card.hidden = false;
}

form.addEventListener('submit', (event) => { event.preventDefault(); searchPokemon(input.value); });
document.querySelectorAll('[data-search]').forEach((button) => button.addEventListener('click', () => { input.value = button.dataset.search; searchPokemon(button.dataset.search); }));

const initialPokemon = new URLSearchParams(window.location.search).get('pokemon');
if (initialPokemon) { input.value = initialPokemon; searchPokemon(initialPokemon); }


