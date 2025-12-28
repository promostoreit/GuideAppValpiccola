<script lang="ts">
  import { getAllCategories } from '$lib/utils/guide-utils';
  import { registerEvent } from '$lib/functions/registerEvent';
  import { createEventDispatcher } from 'svelte';
  
  const dispatch = createEventDispatcher();
  
  export let locations: any[] = [];
  export let selectedCategory = "All";
  
  $: categories = getAllCategories(locations);
  $: realCategories = categories.filter(cat => cat !== "All");
  $: showFilter = realCategories.length > 1;
  
  // Calcola il numero di location per ogni categoria
  $: categoryCounts = (() => {
    try {
      const counts: Record<string, number> = {};
      
      // Inizializza "All" con il numero totale di location
      counts["All"] = locations.length;
      
      // Ensure all other categories (excluding "All") have a count initialized
      categories.forEach(category => {
        if (category !== "All") {
          counts[category] = 0;
        }
      });
      
      // Calcola il conteggio per ciascuna categoria
      locations.forEach(location => {
        if (location && location.category) {
          counts[location.category] = (counts[location.category] || 0) + 1;
        }
      });

      return counts;
    } catch (error) {
      console.error('Error calculating category counts:', error);
      return { "All": locations?.length || 0 };
    }
  })();
  
  function selectCategory(category: string) {
    // Only register event if actually changing the category
    if (category !== selectedCategory) {
      // Register category filter event
      registerEvent(
        window.location.pathname,
        "guide_category_filter",
        false, 
        {
          selected_category: category,
          previous_category: selectedCategory,
          available_categories: categories.length
        }
      );
      
      // Dispatch the category change event
      dispatch('categoryChange', { category });
    }
    
    selectedCategory = category;
  }
</script>

{#if showFilter}
<div class="rounded-xl shadow-sm p-3 sm:p-4 mb-4">
  <div class="flex justify-between items-center mb-2">
    <h2 class="text-base sm:text-lg font-semibold text-gray-dark">Filter by Category</h2>
    {#if selectedCategory !== "All"}
      <button 
        class="text-blue-base hover:text-blue-high text-sm font-medium flex items-center"
        on:click={() => selectCategory("All")}
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
        Clear
      </button>
    {/if}
  </div>
  
  <div class="flex flex-wrap gap-2">
    {#each categories as category}
      <button 
        class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium transition-colors relative {selectedCategory === category ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'} {category === 'All' ? 'all-category' : ''}"
        on:click={() => selectCategory(category)}
      >
        {category}
        {#if categoryCounts[category] !== undefined}
          <span class="category-count {selectedCategory === category ? 'count-selected' : 'count-default'}">
            {categoryCounts[category]}
          </span>
        {/if}
      </button>
    {/each}
  </div>
</div>
{/if}

<style>
  /* Stili per i pulsanti e contatori delle categorie */
  button {
    padding-right: 2.5rem; /* Aumentato lo spazio per numeri grandi */
    position: relative;
    display: flex;
    align-items: center;
  }
  
  .category-count {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    right: 0.5rem; /* Spazio dal bordo destro */
    font-size: 0.7rem;
    height: 1.2rem;
    min-width: 1.2rem;
    border-radius: 0.6rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    padding: 0 0.3rem;
    margin-left: 0.5rem; /* Margine aggiuntivo a sinistra */
    z-index: 1; /* Assicura che il contatore sia sopra il testo */
  }
  
  .count-default {
    background-color: rgba(59, 130, 246, 0.15);
    color: #3b82f6;
  }
  
  .count-selected {
    background-color: rgba(255, 255, 255, 0.25);
    color: white;
  }
  
  /* Stile specifico per la categoria All per aumentare lo spazio tra il testo e il contatore */
  .all-category {
    padding-right: 3.2rem; /* Spazio maggiore per il pulsante All */
  }
</style>
