const form = document.querySelector('#search-form');
const input = document.querySelector('#pokemon-search');
const statusBox = document.querySelector('#status');
const card = document.querySelector('#pokemon-card');
const typeNames = { normal:'Normal', fire:'Fogo', water:'Água', electric:'Elétrico', grass:'Planta', ice:'Gelo', fighting:'Lutador', poison:'Veneno', ground:'Terra', flying:'Voador', psychic:'Psíquico', bug:'Inseto', rock:'Pedra', ghost:'Fantasma', dragon:'Dragão', dark:'Noturno', steel:'Aço', fairy:'Fada' };
const cleanText = (value) => value.replace(/-/g, ' ');
const portugueseName = (items) => items?.find((item) => item.language.name === 'pt')?.name;
const fieldNotes = {
  1: 'Bulbasaur começa a vida com uma semente nas costas. Ela cresce enquanto o Pokémon aproveita a luz do sol.',
  4: 'Charmander tem uma chama na ponta da cauda, que acompanha seu estado e sua energia.',
  7: 'Squirtle pode se recolher no casco para se proteger e lançar jatos de água com precisão.',
  25: 'Pikachu guarda eletricidade nas bochechas e a libera em descargas quando precisa se defender.',
  39: 'Jigglypuff é conhecido pelo canto melodioso, capaz de embalar quem o escuta até o sono.',
  54: 'Psyduck convive com dores de cabeça que, quando se intensificam, despertam seus poderes psíquicos.',
  94: 'Gengar prefere lugares escuros e é conhecido por se aproximar silenciosamente pelas sombras.',
  133: 'Eevee tem características que permitem diferentes caminhos de evolução conforme as condições ao seu redor.',
  150: 'Mewtwo possui grandes capacidades psíquicas e costuma manter distância de outras criaturas.',
  196: 'Espeon percebe mudanças no ambiente e usa a joia da testa para concentrar sua energia psíquica.',
  249: 'Lugia vive longe de áreas habitadas; seus movimentos poderosos podem agitar o mar e o vento.',
  448: 'Lucario percebe a aura ao redor e consegue usá-la para notar a presença e os movimentos de outros seres.'
};
const fallbackDescription = (pokemon, speciesName) => {
  const types = pokemon.types.map(({ type }) => typeNames[type.name] || type.name).join(' e ');
  return `${speciesName} é um Pokémon do tipo ${types}. Nesta ficha, mede ${(pokemon.height / 10).toFixed(1)} m e pesa ${(pokemon.weight / 10).toFixed(1)} kg.`;
};

async function searchPokemon(query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return;
  card.hidden = true;
  statusBox.className = 'status loading';
  statusBox.textContent = `Buscando ${normalized} na PokéAPI…`;
  try {
    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(normalized)}`);
    if (!response.ok) {
      if (response.status === 404) throw new Error('Não encontramos esse Pokémon. Confira o nome ou número e tente novamente.');
      throw new Error('A PokéAPI não respondeu como esperado. Tente novamente em instantes.');
    }
    const pokemon = await response.json();
    let flavor = '';
    let speciesName = cleanText(pokemon.name);
    let localizedAbilities = {};
    const [speciesResult, ...abilityResults] = await Promise.allSettled([
      fetch(pokemon.species.url).then((result) => result.ok ? result.json() : Promise.reject()),
      ...pokemon.abilities.map(({ ability }) => fetch(ability.url).then((result) => result.ok ? result.json() : Promise.reject()))
    ]);
    if (speciesResult.status === 'fulfilled') {
      const species = speciesResult.value;
      speciesName = portugueseName(species.names) || speciesName;
      const entry = species.flavor_text_entries.find((item) => item.language.name === 'pt');
      if (entry) flavor = entry.flavor_text.replace(/[\n\f]/g, ' ').replace(/\s+/g, ' ');
    }
    pokemon.abilities.forEach(({ ability }, index) => {
      const result = abilityResults[index];
      const names = result?.status === 'fulfilled' ? result.value.names : [];
      localizedAbilities[ability.name] = portugueseName(names) || cleanText(ability.name);
    });
    flavor = fieldNotes[pokemon.id] || flavor || fallbackDescription(pokemon, speciesName);
    renderPokemon(pokemon, flavor, speciesName, localizedAbilities);
  } catch (error) {
    statusBox.className = 'status error';
    statusBox.textContent = error instanceof TypeError ? 'Não foi possível conectar. Verifique sua internet e tente de novo.' : error.message;
  }
}

function renderPokemon(pokemon, flavor, speciesName, localizedAbilities) {
  const image = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
  document.querySelector('#pokemon-image').src = image || '';
  document.querySelector('#pokemon-image').alt = image ? `Ilustração de ${speciesName}` : 'Imagem indisponível';
  document.querySelector('#pokemon-name').textContent = speciesName;
  document.querySelector('#number-badge').textContent = `#${String(pokemon.id).padStart(3, '0')}`;
  document.querySelector('#record-number').textContent = String(pokemon.id).padStart(3, '0');
  document.querySelector('#art-number').textContent = String(pokemon.id).padStart(3, '0');
  document.querySelector('#pokemon-flavor').textContent = flavor;
  document.querySelector('#pokemon-height').textContent = `${(pokemon.height / 10).toFixed(1)} m`;
  document.querySelector('#pokemon-weight').textContent = `${(pokemon.weight / 10).toFixed(1)} kg`;
  document.querySelector('#pokemon-xp').textContent = pokemon.base_experience ?? '—';
  document.querySelector('#type-list').replaceChildren(...pokemon.types.map(({ type }) => {
    const tag = document.createElement('span'); tag.className = 'type-tag'; tag.textContent = typeNames[type.name] || type.name; return tag;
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


