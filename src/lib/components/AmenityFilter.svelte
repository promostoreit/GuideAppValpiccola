<script lang="ts">
  import { getAvailableAmenities, getLocationAmenities } from '$lib/utils/guide-utils';
  import { registerEvent } from '$lib/functions/registerEvent';
  import { createEventDispatcher } from 'svelte';

  const dispatch = createEventDispatcher();

  export let locations: any[] = [];
  export let selectedCategory = "All";
  export let selectedAmenity = "All";
  export let selectedAmenities: string[] = [];
  
  // Initialize with "All" if empty
  $: if (selectedAmenities.length === 0) {
    selectedAmenities = ["All"];
  }
  
  // Keep selectedAmenity in sync for backwards compatibility
  $: selectedAmenity = selectedAmenities.length === 1 ? selectedAmenities[0] : "All";
  
  $: availableAmenities = getAvailableAmenities(locations, selectedCategory);
  
  // Reset amenities to 'All' when category changes
  $: {
    if (selectedCategory) {
      resetAmenities();
    }
  }
  
  // Function to reset amenity filters to default
  function resetAmenities() {
    selectedAmenities = ["All"];
    dispatch('amenityChange', { selectedAmenities, selectedAmenity: "All" });
  }

  // Calcola il numero di location per ogni amenity
  $: amenityCounts = (() => {
    const counts: Record<string, number> = {};
    
    // Filtra le location in base alla categoria selezionata
    const categoryLocations = selectedCategory === "All" 
      ? [...locations] 
      : locations.filter(loc => loc && loc.category === selectedCategory);
    
    // Inizializza con "All" che contiene tutte le location filtrate per categoria
    counts["All"] = categoryLocations.length;
    
    // Inizializza i conteggi per tutte le amenities disponibili
    availableAmenities.forEach(amenity => {
      counts[amenity] = 0;
    });
    
    // Calcola il conteggio per ciascuna amenity
    categoryLocations.forEach(location => {
      const locationAmenities = getLocationAmenities(location);
      locationAmenities.forEach(amenity => {
        if (amenity) {
          counts[amenity] = (counts[amenity] || 0) + 1;
        }
      });
    });
    return counts;
  })();
  
  // Check if an amenity is available in the filtered locations
  function isAmenityAvailable(amenity: string) {
    if (amenity === "All") return true;
    
    return availableAmenities.includes(amenity);
  }

  function toggleAmenity(amenity: string) {
    // Keep track of previous state for event tracking
    const previousAmenities = [...selectedAmenities];

    if (amenity === "All") {
      // Select only "All" and deselect others
      selectedAmenities = ["All"];
      
      // Register amenity clear event if there were previous non-All selections
      if (previousAmenities.length > 0 && !previousAmenities.includes("All")) {
        registerEvent(window.location.pathname, "guide_amenity_cleared", false, {
          previous_amenities: previousAmenities.join(", ")
        });
      }
    } else {
      // Handle toggle for specific amenities
      if (selectedAmenities.includes("All")) {
        // Remove "All" when selecting a specific amenity
        selectedAmenities = [amenity];
      } else if (selectedAmenities.includes(amenity)) {
        // Remove the amenity if already selected
        selectedAmenities = selectedAmenities.filter(a => a !== amenity);
        // If no amenities left, set back to "All"
        if (selectedAmenities.length === 0) {
          selectedAmenities = ["All"];
        }
      } else {
        // Add the amenity to selection
        selectedAmenities = [...selectedAmenities, amenity];
      }
      
      // Register amenity change event
      registerEvent(window.location.pathname, "guide_amenity_filter", false, {
        selected_amenities: selectedAmenities.join(", "),
        previous_amenities: previousAmenities.join(", ")
      });
    }
    
    // Notify parent component about change
    dispatch('amenityChange', { selectedAmenities, selectedAmenity });
  }
</script>

<div class="rounded-xl shadow-sm p-3 sm:p-4 mb-0">
  <div class="flex justify-between items-center mb-2">
    <h2 class="text-base sm:text-lg font-semibold text-gray-dark">Filter by Amenities</h2>
    
    {#if selectedAmenities.length > 0 && !selectedAmenities.includes('All')}
      <button 
        class="text-blue-base hover:text-blue-high text-sm font-medium flex items-center"
        on:click={() => toggleAmenity("All")}
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
        Clear
      </button>
    {/if}
  </div>
  
  <div class="flex flex-wrap gap-2">
    <button
      class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium relative
             {selectedAmenities.includes('All') ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}"
      on:click={() => toggleAmenity('All')}
    >
      All
      {#if amenityCounts['All'] !== undefined}
        <span class="amenity-count {selectedAmenities.includes('All') ? 'count-selected' : 'count-default'}">
          {amenityCounts['All']}
        </span>
      {/if}
    </button>
    
    {#each availableAmenities as amenity}
      {#if amenity !== 'All' && isAmenityAvailable(amenity)}
        <button
          class="px-2 py-1 rounded-full text-xs sm:text-sm font-medium relative
                 {selectedAmenities.includes(amenity) ? 'bg-blue-600 text-white' : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200'}
                 {!isAmenityAvailable(amenity) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}"
          disabled={!isAmenityAvailable(amenity)}
          on:click={() => toggleAmenity(amenity)}
        >
          {amenity}
          {#if amenityCounts[amenity] !== undefined}
            <span class="amenity-count {selectedAmenities.includes(amenity) ? 'count-selected' : 'count-default'}">
              {amenityCounts[amenity]}
            </span>
          {/if}
        </button>
      {/if}
    {/each}
  </div>
</div>

<style>
  /* Stile per i pulsanti e contatori delle amenities */
  button {
    padding-right: 1.8rem; /* Aumentato lo spazio per il contatore */
    position: relative;
  }
  
  .amenity-count {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    right: 0.5rem; /* Aumentato lo spazio dal bordo destro */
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
</style>