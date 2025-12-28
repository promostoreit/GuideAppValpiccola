<script lang="ts">
  import { registerEvent } from '$lib/functions/registerEvent';
  import { createEventDispatcher } from 'svelte';
  
  // Props
  export let locations = [];
  export let selectedFavoriteFilter = "All"; // Può essere "All", "Liked", "Disliked"
  
  // Dispatcher per inviare eventi al componente genitore
  const dispatch = createEventDispatcher();
  
  // Funzione per selezionare un filtro di preferenze
  function selectFavoriteFilter(filter: string) {
    if (filter === selectedFavoriteFilter) return; // Evita di ripetere la stessa selezione
    
    // Memorizza il filtro precedente per l'evento di analytics
    const previousFilter = selectedFavoriteFilter;
    
    // Aggiorna il filtro selezionato
    selectedFavoriteFilter = filter;
    
    // Dispatch dell'evento per il componente genitore
    dispatch('favoriteChange', { selectedFavoriteFilter });
    
    // Registra l'evento per analytics
    registerEvent(
      window.location.pathname,
      "guide_favorite_filter_changed",
      false,
      {
        previous_filter: previousFilter,
        new_filter: filter,
        liked_count: favoriteCounts['Liked'] || 0,
        disliked_count: favoriteCounts['Disliked'] || 0
      }
    );
  }
  
  // Import userPreferences store
  import { userPreferences } from '$lib/stores/userPreferencesDB';
  
  // Calcola il numero di location per ciascun filtro
  $: favoriteCounts = (() => {
    const counts = {
      "All": locations.length,
      "Liked": 0,
      "Disliked": 0
    };
    
    // Use the actual counts from the userPreferences store directly
    if ($userPreferences) {
      // Accesso corretto alle dimensioni delle collezioni di like/dislike
      counts["Liked"] = $userPreferences.likedLocations ? 
        (Array.isArray($userPreferences.likedLocations) 
          ? $userPreferences.likedLocations.length 
          : ($userPreferences.likedLocations instanceof Set 
              ? $userPreferences.likedLocations.size 
              : Object.keys($userPreferences.likedLocations).length)) 
        : 0;
        
      counts["Disliked"] = $userPreferences.dislikedLocations ? 
        (Array.isArray($userPreferences.dislikedLocations) 
          ? $userPreferences.dislikedLocations.length 
          : ($userPreferences.dislikedLocations instanceof Set 
              ? $userPreferences.dislikedLocations.size 
              : Object.keys($userPreferences.dislikedLocations).length)) 
        : 0;
    }
    
    return counts;
  })();
  
  // Verifica se mostrare il filtro basato sulla presenza di mi piace/non mi piace
  // Prima mostravamo il filtro solo se c'erano elementi con like/dislike
  // Ora mostriamo sempre il filtro per permettere di utilizzarlo quando si aggiungono preferenze
  $: showFavoriteFilter = true; // Sempre visibile
</script>

{#if showFavoriteFilter}
<div class="rounded-lg shadow-sm p-4 mb-2">
  <div class="flex items-center justify-between mb-3">
    <h2 class="text-base sm:text-lg font-semibold text-gray-dark">My Preferences</h2>
  </div>
  
  <div class="flex flex-wrap gap-2">
    <button
      class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium relative
             {selectedFavoriteFilter === 'All' ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}"
      on:click={() => selectFavoriteFilter('All')}
    >
      All
      {#if favoriteCounts['All'] !== undefined}
        <span class="favorite-count {selectedFavoriteFilter === 'All' ? 'count-selected' : 'count-default'}">
          {favoriteCounts['All']}
        </span>
      {/if}
    </button>
    
    <!-- Always show "I Like" button -->
    <button
      class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium relative
             {selectedFavoriteFilter === 'Liked' ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}"
      on:click={() => selectFavoriteFilter('Liked')}
    >
      <div class="flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="thumb-icon {selectedFavoriteFilter === 'Liked' ? 'icon-selected' : ''}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M7 10v12"></path>
          <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"></path>
        </svg>
        <span class="ml-1">I Like</span>
      </div>
      {#if favoriteCounts['Liked'] !== undefined}
        <span class="favorite-count {selectedFavoriteFilter === 'Liked' ? 'count-selected' : 'count-default'}">
          {favoriteCounts['Liked']}
        </span>
      {/if}
    </button>
    
    <!-- Always show "I Don't Like" button -->
    <button
      class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium relative
             {selectedFavoriteFilter === 'Disliked' ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}"
      on:click={() => selectFavoriteFilter('Disliked')}
    >
      <div class="flex items-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="thumb-icon {selectedFavoriteFilter === 'Disliked' ? 'icon-selected' : ''}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 14V2"></path>
          <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"></path>
        </svg>
        <span class="ml-1">I Don't Like </span>
      </div>
      {#if favoriteCounts['Disliked'] !== undefined}
        <span class="favorite-count {selectedFavoriteFilter === 'Disliked' ? 'count-selected' : 'count-default'}">
          {favoriteCounts['Disliked']}
        </span>
      {/if}
    </button>
  </div>
</div>
{/if}

<style>
  /* Stili per i pulsanti e contatori delle preferenze */
  button {
    padding-right: 2.2rem; /* Aumentato lo spazio per il contatore */
    position: relative;
    margin-right: 0.25rem; /* Aggiunto spazio tra i bottoni */
    min-width: 85px; /* Larghezza minima per evitare sovrapposizioni */
  }
  
  .favorite-count {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    right: 0.5rem; /* Spazio dal bordo destro */
    font-size: 0.65rem;
    height: 1.1rem;
    min-width: 1.1rem;
    border-radius: 0.55rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 500;
    padding: 0 0.2rem;
  }
  
  .count-default {
    background-color: rgba(59, 130, 246, 0.15);
    color: #3b82f6;
  }
  
  .count-selected {
    background-color: rgba(255, 255, 255, 0.25);
    color: white;
  }
  
  /* Stili per le icone dei pollici */
  .thumb-icon {
    margin-right: 2px;
    transition: transform 0.2s ease, filter 0.2s ease;
  }
  
  .icon-selected {
    transform: scale(1.2);
    filter: drop-shadow(0 0 2px rgba(255, 255, 255, 0.7));
  }
  
  /* Animazione su hover per i pulsanti non selezionati */
  button:hover .thumb-icon:not(.icon-selected) {
    transform: scale(1.1);
  }
</style>
