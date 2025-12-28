<script lang="ts">
  import { getAllCategories, getAvailableAmenities } from '$lib/utils/guide-utils';
  import { registerEvent } from '$lib/functions/registerEvent';
  import CategoryFilter from './CategoryFilter.svelte';
  import AmenityFilter from './AmenityFilter.svelte';
  import FavoriteFilter from './FavoriteFilter.svelte';
  import { onMount } from 'svelte';

  // Props
  export let locations = [];
  export let selectedCategory = "All";
  export let selectedAmenity = "All";
  export let selectedAmenities: string[] = [];
  export let selectedFavoriteFilter = "All"; // Nuovo filtro per preferiti: "All", "Liked", "Disliked"
  
  // State variables
  let isExpanded = true; // Sempre espanso per mostrare sempre i filtri
  let isMobile = false;

  // Check if device is mobile on mount
  onMount(() => {
    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);

    return () => {
      window.removeEventListener('resize', checkIsMobile);
    };
  });

  function checkIsMobile() {
    isMobile = window.innerWidth < 768; // Standard breakpoint for mobile
  }

  // Compute whether to show category filter
  $: categories = getAllCategories(locations);
  $: realCategories = categories.filter(cat => cat !== "All");
  $: showCategoryFilter = realCategories.length > 1;
  
  // Mostra i filtri delle amenities in due casi:
  // 1. Se la categoria selezionata è diversa da "All"
  // 2. Se c'è una sola categoria reale disponibile (automaticamente mostriamo le amenities)
  $: showAmenityFilter = selectedCategory !== "All" || realCategories.length === 1;
  
  // Handle filter changes
  function handleAmenityChange(event) {
    selectedAmenity = event.detail.selectedAmenity;
    selectedAmenities = event.detail.selectedAmenities;
  }
  
  // Handle favorite filter changes
  function handleFavoriteChange(event) {
    selectedFavoriteFilter = event.detail.selectedFavoriteFilter;
    
    // Registra l'evento per analytics
    registerEvent(
      window.location.pathname,
      "guide_favorite_filter_applied",
      false,
      {
        filter_type: selectedFavoriteFilter
      }
    );
  }
</script>

<div class="{isMobile ? 'mobile' : 'desktop'}">
  <div>
      
      <FavoriteFilter
        {locations}
        bind:selectedFavoriteFilter
        on:favoriteChange={handleFavoriteChange}
      />
      
      {#if showCategoryFilter}
        <CategoryFilter
          {locations}
          bind:selectedCategory
        />
      {/if}
      
      {#if showAmenityFilter}
        <AmenityFilter
          {locations}
          {selectedCategory}
          bind:selectedAmenity
          bind:selectedAmenities
          on:amenityChange={handleAmenityChange}
        />
      {/if}
    </div>
</div>

<style>
  
  .filter-bar.desktop {
    padding: 1rem;
    border-bottom: 2px solid #4ade80; /* Bordo verde per desktop */
  }
  
  .filter-content {
    padding: 0.5rem;
    max-height: 70vh;
    overflow-y: auto;
  }
  /* Mantieni i componenti interni (CategoryFilter, AmenityFilter) con sfondo bianco */
  :global(.filter-bar .bg-white) {
    background-color: white !important;
    margin-bottom: 0.5rem;
  }
</style>
