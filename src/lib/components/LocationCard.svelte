<script lang="ts">
  import { 
    getLocationDescription, 
    getLocationAmenities,
    type Location
  } from '$lib/utils/guide-utils';
  import { registerEvent } from '$lib/functions/registerEvent';
  import { userPreferences } from '$lib/stores/userPreferencesDB';
  import { onMount } from 'svelte';
  
  export let location: Location;
  export let expandedCards: string[] = [];
  export let onViewMap: (locationId: string) => void;
  
  $: locationData = location;
  $: description = getLocationDescription(location);
  $: amenities = getLocationAmenities(location);
  
  // Make like/dislike status fully reactive based on the current location
  $: locationId = locationData?.cid || '';
  $: isLiked = $userPreferences.likedLocations.has(locationId);
  $: isDisliked = $userPreferences.dislikedLocations.has(locationId);
  
  // For visual consistency, if both states are somehow true, prioritize the like state
  // but don't try to modify the store here as it creates a circular reference
  $: isVisuallyDisliked = isDisliked && !isLiked;
  
  function handleLike() {
    const locationId = locationData?.cid || '';
    userPreferences.likeLocation(locationId);
    
    // Register analytics event
    registerEvent(
      window.location.pathname,
      isLiked ? "guide_location_unlike" : "guide_location_like",
      false,
      {
        location_id: locationId,
        location_title: locationData?.title || 'Unnamed Location',
        location_category: location.category || ''
      }
    );
  }
  
  function handleDislike() {
    const locationId = locationData?.cid || '';
    userPreferences.dislikeLocation(locationId);
    
    // Register analytics event
    registerEvent(
      window.location.pathname,
      isDisliked ? "guide_location_undislike" : "guide_location_dislike",
      false,
      {
        location_id: locationId,
        location_title: locationData?.title || 'Unnamed Location',
        location_category: location.category || ''
      }
    );
  }
  
  function toggleExpand() {
    // Use cid from locationData, falling back to empty string if undefined
    const locationId = locationData?.cid || '';
    const index = expandedCards.indexOf(locationId);
    const newState = index === -1 ? 'expanded' : 'collapsed';
    
    // Register event when user expands/collapses a card
    registerEvent(
      window.location.pathname, 
      "guide_location_card_toggle", 
      false, 
      {
        location_id: locationId,
        location_title: locationData?.title || 'Unnamed Location',
        location_category: location.category || '',
        new_state: newState
      }
    );
    
    if (index > -1) {
      expandedCards = expandedCards.filter(id => id !== locationId);
    } else {
      expandedCards = [...expandedCards, locationId];
    }
  }
  
  function handleViewOnMap() {
    // Register event when user views a location on map
    registerEvent(window.location.pathname, "Guide View Location On Map", false, {
      location_id: locationData?.cid || '',
      location_title: locationData?.title || 'Unnamed Location',
      location_category: location.category || ''
    });
    
    onViewMap(locationData?.cid || '');
  }
  
  function handleOpenExternalMap() {
    // Register event when user opens location in Google Maps
    if (locationData?.cid) {
      registerEvent(
        window.location.pathname,
        "guide_open_external_map", 
        false, 
        {
          location_id: locationData.cid,
          location_title: locationData?.title || 'Unnamed Location',
          location_category: location.category || '',
          external_service: 'Google Maps'
        }
      );
    }
  }
  
  function handleWebsiteClick() {
    // Register event when user clicks on website link
    if (locationData?.website) {
      registerEvent(
        window.location.pathname, 
        "guide_visit_location_website", 
        false, 
        {
          location_id: locationData?.cid || '',
          location_title: locationData?.title || 'Unnamed Location',
          location_category: location.category || '',
          website_url: locationData.website
        }
      );
    }
  }
  
  function handlePhoneCall() {
    // Register event when user clicks on phone number
    if (locationData?.phone) {
      registerEvent(
        window.location.pathname,
        "guide_call_location",
        false, 
        {
          location_id: locationData?.cid || '',
          location_title: locationData?.title || 'Unnamed Location',
          location_category: location.category || '',
          phone: locationData.phone
        }
      );
    }
  }
  
  $: isExpanded = expandedCards.includes(locationData?.cid || '');

  // Ensure the category is correctly formatted for display
  $: displayCategory = location.category || '';
</script>

{#if locationData}
  <div 
    id="location-{locationData?.cid}"
    class="bg-white rounded-xl shadow-lg overflow-hidden transition-transform hover:shadow-xl"
  >
    <div class="p-4 bg-gradient-to-r from-blue-600 to-blue-500 text-white">
      <div class="flex justify-between items-center">
        <div>
          <h3 class="font-bold text-xl">{locationData.title || 'Unnamed Location'}</h3>
          <p class="text-blue-100">{displayCategory}</p>
        </div>
        
        <!-- Like/Dislike buttons -->
        <div class="flex space-x-2">
          <button 
            class="w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 {isLiked ? 'bg-green-600 hover:bg-green-700 shadow-lg shadow-green-500/50' : 'bg-white/20 hover:bg-white/30'}" 
            on:click={handleLike}
            title="I Like"
            aria-label={isLiked ? "Remove I Like" : "I Like"}
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transform transition-transform duration-200 {isLiked ? 'scale-125' : ''}" 
              viewBox="0 0 24 24" fill={isLiked ? "white" : "none"} stroke="white" stroke-width={isLiked ? "0" : "2"} stroke-linecap="round" stroke-linejoin="round">
              <path d="M7 10v12"></path>
              <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"></path>
            </svg>
            {#if isLiked}
              <span class="absolute -top-1 -right-1 flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            {/if}
          </button>
          <button 
            class="w-9 h-9 flex items-center justify-center rounded-full transition-all duration-200 {isDisliked ? 'bg-yellow-600 hover:bg-yellow-700 shadow-lg shadow-yellow-500/50' : 'bg-white/20 hover:bg-white/30'}" 
            on:click={handleDislike}
            title="I Don't Like"
            aria-label={isDisliked ? "Remove I Don't Like" : "I Don't Like"}
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 transform transition-transform duration-200 {isDisliked ? 'scale-125' : ''}" 
              viewBox="0 0 24 24" fill={isDisliked ? "white" : "none"} stroke="white" stroke-width={isDisliked ? "0" : "2"} stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 14V2"></path>
              <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"></path>
            </svg>
            {#if isDisliked}
              <span class="absolute -top-1 -right-1 flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            {/if}
          </button>
        </div>
      </div>
    </div>
    
    <div class="p-5">
      <!-- Always visible content -->
      {#if description}
        <p class="text-gray-700 mb-4">{description}</p>
      {/if}
      
      {#if locationData.review_rating}
        <div class="flex items-center mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-amber-500 mr-2 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <span class="text-gray-700">{locationData.review_rating} ({locationData.review_count} reviews)</span>
        </div>
      {/if}
      
      {#if amenities.length > 0}
        <div class="mb-4">
          <h4 class="font-medium text-gray-dark mb-2">Amenities</h4>
          <div class="flex flex-wrap gap-2">
            {#each amenities as amenity}
              <span class="px-2 py-1 bg-gray-100 text-gray-800 rounded-md text-xs">
                {amenity}
              </span>
            {/each}
          </div>
        </div>
      {/if}

      <!-- Expandable content -->
      {#if isExpanded}
        <div class="mt-4 pt-4 border-t border-gray-100 space-y-3">
          {#if locationData.address}
            <div class="flex items-start">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-500 mr-2 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span class="text-gray-700">{locationData.address}</span>
            </div>
          {/if}
          
          {#if locationData.phone}
            <div class="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-500 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <a href={`tel:${locationData.phone}`} class="text-blue-base hover:underline" on:click={handlePhoneCall}>{locationData.phone}</a>
            </div>
          {/if}
          
          {#if locationData.website}
            <div class="flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-500 mr-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
              <a href={locationData.website} target="_blank" rel="noopener noreferrer" class="text-blue-base hover:underline" on:click={handleWebsiteClick}>Visit Website</a>
            </div>
          {/if}
          
          <div class="grid grid-cols-1 gap-2 mt-4">
            <button 
              class="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
              on:click={handleViewOnMap}
            >
              View on Map
            </button>
            
            {#if locationData.cid}
              <a 
                href={`https://www.google.com/maps?cid=${locationData.cid}`}
                target="_blank"
                rel="noopener noreferrer"
                class="w-full py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 rounded-md transition-colors flex items-center justify-center"
                on:click={handleOpenExternalMap}
              >
                <img src="/google-maps-logo.png" alt="Google Maps" class="h-4 w-4 mr-2">
                Open in Google Maps
              </a>
            {/if}
          </div>
        </div>
      {/if}

      <!-- Show more/less button -->
      <button 
        class="mt-4 w-full py-2 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-md transition-colors flex items-center justify-center text-sm font-medium border border-gray-200"
        on:click={toggleExpand}
      >
        {#if isExpanded}
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" />
          </svg>
          Show Less
        {:else}
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
          Show More
        {/if}
      </button>
    </div>
  </div>
{/if}