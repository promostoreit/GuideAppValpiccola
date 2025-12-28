<script lang="ts">
  import LocationCard from '$lib/components/LocationCard.svelte';
  import type { Location } from '$lib/utils/guide-utils';

  export let filteredLocations: Location[] = [];
  export let selectedCategory = "All";
  export let selectedAmenity = "All";
  export let expandedCards: string[] = [];
  export let onViewMap: (locationId: string) => void;
  // Add an optional prop for multiple amenities
  export let selectedAmenities: string[] = [];

</script>

<div class="bg-white rounded-xl shadow-sm p-4 sm:p-6 mb-4">
  <h2 class="text-lg sm:text-xl font-semibold text-gray-dark pb-4">
    Explore {filteredLocations.length} Locations
  </h2>
  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {#if filteredLocations && filteredLocations.length > 0}
      {#each filteredLocations as location}
        <LocationCard 
          {location} 
          {expandedCards} 
          {onViewMap} 
        />
      {/each}
    {:else}
      <p class="col-span-full text-center text-gray-500 italic py-10">No locations found matching the selected filters.</p>
    {/if}
  </div>
</div>
