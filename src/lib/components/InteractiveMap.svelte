<!-- filepath: /Users/roberto/Code/Valpiccola/WebGuide/src/lib/components/InteractiveMap.svelte -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { 
    getLocationDescription,
    type Location, 
    type ExtendedMarker 
  } from '$lib/utils/guide-utils';
  import { registerEvent } from '$lib/functions/registerEvent';
  
  export let locations: Location[] = [];
  export let filteredLocations: Location[] = [];
  export let activeLocationId: string | null = null;
  
  let mapElement: HTMLDivElement;
  let map: L.Map | null = null;
  let markers: ExtendedMarker[] = [];
  let defaultIcon: L.DivIcon;
  let mapInitialized = false;
  let mapElementId = `map-${Math.random().toString(36).substring(2, 9)}`;
  
  // Map state variables
  let isMobile = false;
  let mapZIndex = 1000; // Always visible (high z-index)
  
  // Update map position and size based on screen size
  function updateMapDimensions() {
    if (typeof window !== 'undefined') {
      isMobile = window.innerWidth < 640;
    }
  }

  // Category to color mapping - more flexible than using static icons
  const categoryColorMap = {
    "Beaches": "#1e88e5", // blue
    "Restaurants": "#e53935", // red
    "Ice Creams": "#8e24aa", // purple
    "Trekking": "#43a047", // green
    "Playground": "#ffb300", // amber
    "Farms": "#6d4c41", // brown
    "Parks": "#2e7d32", // dark green
    "Museums": "#f4511e", // deep orange
    "Street Food": "#ff6f00", // amber darken-4
    "View Points": "#00897b", // teal
    "Traditional Restaurants": "#d81b60", // pink darken-1
    "Campings": "#558b2f" // light green darken-3
  };
  
  // Fallback color for categories not in the map
  const defaultCategoryColor = "#607d8b"; // blue grey
  
  // Function to get the appropriate icon for a category
  function getCategoryIcon(category: string): L.DivIcon {
    // Get color from map or use default
    const color = category && categoryColorMap[category] ? categoryColorMap[category] : defaultCategoryColor;
    
    // Get the first letter or first 2 letters if it's a compound word
    let abbreviation = '';
    if (category) {
      const words = category.split(' ');
      if (words.length > 1) {
        // For multi-word categories, use first letter of first two words
        abbreviation = (words[0][0] + words[1][0]).toUpperCase();
      } else {
        // For single word, use first 2 letters
        abbreviation = category.substring(0, 2).toUpperCase();
      }
    } else {
      abbreviation = '•'; // Default for no category
    }
    
    return L.divIcon({
      html: `
        <div class="marker-pin" style="background-color: ${color};">
          <span class="marker-text">${abbreviation}</span>
        </div>
      `,
      iconSize: [30, 42],
      iconAnchor: [15, 42],
      popupAnchor: [0, -42],
      className: 'custom-marker'
    });
  }
  
  // Function to highlight a location on the map
  export function highlightLocation(locationId: string) {
    // Track when users view specific locations on the map
    registerEvent(
      window.location.pathname,
      "guide_location_highlighted",
      false, 
      {
        location_id: locationId
      }
    );
    
    // If map isn't initialized yet, initialize it
    if (!mapInitialized) {
      setTimeout(() => {
        initializeMap();
        // Try again to highlight after map is initialized
        setTimeout(() => highlightLocation(locationId), 300);
      }, 100);
      return;
    } else if (map) {
      // Resize map to ensure proper display
      setTimeout(() => {
        if (map) {
          map.invalidateSize();
        }
      }, 100);
    }
    
    const markerIndex = markers.findIndex(m => m.locationId === locationId);
    if (markerIndex >= 0) {
      markers[markerIndex].openPopup();
      
      // Center map on the marker
      if (map) {
        map.setView(markers[markerIndex].getLatLng(), 15);
      }
    }
  }
  
  // Function to update the map with filtered locations
  export function updateMapMarkers() {
    if (!map) return;
    
    // Hide all markers
    markers.forEach(marker => {
      map!.removeLayer(marker);
    });
    
    // Show only markers that match the filters
    // Use all locations if filteredLocations is empty or has just one item
    const locationsToShow = (filteredLocations?.length <= 1) ? locations : filteredLocations;
    
    // Conta quanti marker vengono effettivamente aggiunti
    let markersAdded = 0;
    
    locationsToShow.forEach((location: Location) => {
      // Get CID from either new or old data structure
      const locationCid = location.cid;
      const matchingMarker = markers.find(m => m.locationId === locationCid);
      
      if (matchingMarker && map) {
        matchingMarker.addTo(map);
        markersAdded++;
      } else if (!matchingMarker && locationCid) {
        console.warn(`No marker found for location CID ${locationCid}`);
      }
    });
  }
  
  $: if (filteredLocations && map) {
    updateMapMarkers();
  }
  
  $: if (activeLocationId && map) {
    highlightLocation(activeLocationId);
  }
  
  // Clean up any existing map instance before initializing a new one
  function cleanupMap() {
    if (map) {
      try {
        // Remove all event listeners
        map.off();
        // Remove all layers
        map.eachLayer((layer) => {
          map!.removeLayer(layer);
        });
        // Remove the map
        map.remove();
        map = null;
        markers = [];
        mapInitialized = false;
        
        // Clean up any Leaflet-related attributes on the container
        if (mapElement) {
          Array.from(mapElement.attributes).forEach(attr => {
            if (attr.name.startsWith('data-leaflet') || attr.name.startsWith('leaflet')) {
              mapElement.removeAttribute(attr.name);
            }
          });
          
          // Remove all child elements
          while (mapElement.firstChild) {
            mapElement.removeChild(mapElement.firstChild);
          }
        }
      } catch (e) {
        console.error("Error cleaning up map:", e);
      }
    }
  }
  
  function initializeMap() {
    if (!mapElement || mapInitialized || map) {
        return; // Don't initialize if element doesn't exist or map already exists
    }
    
    // Clean up any existing map first
    cleanupMap();
    import('leaflet').then((L) => {
      // Add Leaflet CSS
      if (!document.querySelector('#leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
        link.crossOrigin = '';
        document.head.appendChild(link);
      }
      
      try {
        // Initialize the map only if element exists and no map is initialized
        if (!mapInitialized && mapElement) {
          // Initialize the map
          map = L.map(mapElement, {
            zoomControl: false,
            scrollWheelZoom: false
          }).setView([45.7, 10.05], 12); // Default center on Lago Iseo area
          
          mapInitialized = true;
          
          // Add zoom control to top right
          L.control.zoom({
            position: 'topright'
          }).addTo(map);
          
          // Add the OpenStreetMap tiles
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19
          }).addTo(map);
          
          // Create default icon
          defaultIcon = L.divIcon({
            html: `<div class="marker-pin"></div>`,
            iconSize: [30, 42],
            iconAnchor: [15, 42],
            popupAnchor: [0, -42],
            className: 'custom-marker'
          });
      
          // Add markers for each location with coordinates
          if (locations && locations.length > 0) {
            let bounds = L.latLngBounds();
            
            locations.forEach((location: Location, index: number) => {
              const locationData = location;
              const description = getLocationDescription(location);
              
              if (locationData && locationData.latitude && locationData.longitude) {
                // Use category-specific icon if available
                const category = location.category || '';
                const icon = getCategoryIcon(category);
                
                // Generate stars display based on rating
                const rating = locationData.review_rating || 0;
                const fullStars = Math.floor(rating);
                const hasHalfStar = rating % 1 >= 0.5;
                
                let starsHTML = '';
                // Only display stars if we have a rating
                if (rating > 0) {
                  for (let i = 0; i < 5; i++) {
                    if (i < fullStars) {
                      starsHTML += '<span class="star-filled">★</span>'; // Full star
                    } else if (i === fullStars && hasHalfStar) {
                      starsHTML += '<span class="star-half">★</span>'; // Half star
                    } else {
                      starsHTML += '<span class="star-empty">★</span>'; // Empty star
                    }
                  }
                }
                
                try {
                  // Usa l'icona categoria-specifica come nella versione funzionante
                  const marker = L.marker([locationData.latitude, locationData.longitude], {
                    icon: icon
                  })
                    .bindPopup(`
                      <div class="popup-content">
                        <div class="popup-header">
                          <h3 class="popup-title">${locationData.title || 'Location'}</h3>
                          <div class="popup-category-container">
                            <span class="popup-category">${location.category || ''}</span>
                            ${rating > 0 ? `
                              <div class="popup-rating-pill">
                                <span class="star-icon">★</span>
                                <span>${rating.toFixed(1)}</span>
                              </div>
                            ` : ''}
                          </div>
                        </div>
                        
                        <div class="popup-description-container">
                          <p class="popup-description">${description ? description.substring(0, 100) + (description.length > 100 ? '...' : '') : 'No description available'}</p>
                          <button class="popup-button" onclick="document.dispatchEvent(new CustomEvent('scrollToLocation', {detail: '${location.cid}'}))">Details</button>
                        </div>
                      </div>
                    `, {
                      className: 'custom-popup'
                    });
                  
                  // Add location ID to marker for reference
                  // Estendi l'oggetto marker con una proprietà personalizzata
                  const extendedMarker = marker as ExtendedMarker;
                  // Use CID from either new or old data structure
                  const locationId = location.cid;
                  extendedMarker.locationId = locationId;
                  markers.push(extendedMarker);
                  
                  // Extend bounds for this location
                  bounds.extend([locationData.latitude, locationData.longitude]);
                  
                  // Marker added to collection
                } catch (err) {
                  console.error(`Error adding marker for location ${locationData.title}:`, err);
                }
              } else {
                console.warn(`Location ${index} missing coordinates:`, location);
              }
            });
            
            // Fit the map to show all markers if we have any
            if (markers.length > 0) {
              
              // QUESTA È LA PARTE CRUCIALE - Aggiungere tutti i marker insieme alla mappa
              markers.forEach(marker => marker.addTo(map));
              
              try {
                // Fit the map to show all markers - utilizziamo parametri semplici
                map.fitBounds(bounds, { padding: [30, 30] });
                
                // Aggiungiamo un piccolo timeout per assicurarci che la mappa si adatti correttamente
                setTimeout(() => {
                  if (map) {
                    // Force a redraw of the map
                    map.invalidateSize(true);
                  }
                }, 300);
              } catch (err) {
                console.error('Error fitting bounds:', err);
                // Fallback: impostare la vista su un punto appropriato
                map.setView([40.7, 24.6], 10);
              }
            } else {
              console.warn('No markers were added to the map');
            }
          }
          
          // Enable map interaction when mouse is over it
          mapElement.addEventListener('mouseenter', () => {
            if (map) map.scrollWheelZoom.enable();
          });
          
          mapElement.addEventListener('mouseleave', () => {
            if (map) map.scrollWheelZoom.disable();
          });
          
          // Listen for custom event to scroll to location
          document.addEventListener('scrollToLocation', (e: any) => {
            const locationId = e.detail;
            const element = document.getElementById(`location-${locationId}`);
            if (element) {
              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
              highlightLocation(locationId);
            }
          });
    
          // Add location found event handler
          map.on('locationfound', function(e: any) {
            // Remove existing location marker if it exists
            if (window.userLocationMarker) {
              map!.removeLayer(window.userLocationMarker);
            }
            if (window.userLocationCircle) {
              map!.removeLayer(window.userLocationCircle);
            }
    
            // Create a marker for user location
            const locationIcon = L.divIcon({
              html: `<div class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md"></div>`,
              className: 'custom-location-marker',
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            });
    
            window.userLocationMarker = L.marker(e.latlng, { icon: locationIcon }).addTo(map!);
            window.userLocationCircle = L.circle(e.latlng, {
              radius: e.accuracy / 2,
              color: '#3b82f6',
              fillColor: '#3b82f6',
              fillOpacity: 0.15,
              weight: 2
            }).addTo(map!);
          });
    
          // Add location error event handler
          map.on('locationerror', function(e: any) {
            alert('Unable to find your location. Please make sure you have granted location permissions.');
          });
        }
      } catch (error) {
        console.error("Error initializing map:", error);
        cleanupMap();
      }
    }).catch(error => {
      console.error("Error loading Leaflet:", error);
    });
  }
  
  export function findUserLocation() {
    registerEvent(
      window.location.pathname, 
      "guide_user_location_request",
      true,
      {}
    );
    
    if (map) {
      map.locate({setView: true, maxZoom: 16});
    }
  }
  
  // Clean up on component unmount
  onMount(() => {
    // Initialize map dimensions
    updateMapDimensions();
    
    // Add window resize event listener
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', updateMapDimensions);
    }
    
    // Initialize map immediately
    setTimeout(() => {
      initializeMap();
    }, 100);
    
    return () => {
      cleanupMap();
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', updateMapDimensions);
      }
    };
  });
  
  // Extend Window interface to include our custom properties
  declare global {
    interface Window {
      userLocationMarker?: L.Marker;
      userLocationCircle?: L.Circle;
    }
  }
</script>

<!-- Map container - occupying space between header and bottom bar -->
<div class="fixed inset-x-0 bottom-16 top-[var(--header-height,56px)] z-[1000]">
  
  <div bind:this={mapElement} id={mapElementId} class="h-[calc(100%-76px)] w-full relative"></div>
  
  <!-- Location button - positioned to cover the attribution control -->
  <div class="relative w-full">
    <button
      class="w-full h-10 bg-blue-600 text-white flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors z-10 relative"
      on:click={findUserLocation}
      aria-label="Show my position"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
      </svg>
      <span class="font-medium">Show my position</span>
    </button>
  </div>
</div>

<style>
  /* Update styling to use regular CSS instead of @apply */
  :global(.custom-marker) {
    background: transparent;
    border: 0;
  }
  
  :global(.marker-pin) {
    width: 30px;
    height: 30px;
    border-radius: 100% 100% 100% 0;
    background: var(--blue-base);
    position: absolute;
    transform: rotate(-45deg);
    left: 50%;
    top: 50%;
    margin: -15px 0 0 -15px;
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  :global(.marker-text) {
    position: relative;
    z-index: 10;
    transform: rotate(45deg);
    color: white;
    font-weight: bold;
    font-size: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  
  :global(.leaflet-popup-content-wrapper) {
    border-radius: 8px;
    padding: 0;
    overflow: hidden;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  }
  
  :global(.leaflet-popup-content) {
    margin: 0;
    width: 280px !important;
  }
  
  /* Completely hide attribution control */
  :global(.leaflet-control-attribution) {
    display: none !important;
  }
  
  /* Ensure location button covers the bottom area completely */
  :global(.location-button-container) {
    z-index: 1000;
    position: relative;
  }
  
  /* Mobile-specific styles */
  @media (max-width: 640px) {
    :global(.leaflet-popup-content) {
      width: 200px !important;
    }
    
    :global(.popup-header) {
      padding: 0.4rem 0.5rem;
    }
    
    :global(.popup-title) {
      font-size: 0.9rem;
    }
    
    :global(.popup-category) {
      font-size: 0.75rem;
    }
    
    :global(.popup-description-container) {
      padding: 0.5rem;
      gap: 0.5rem;
    }
    
    :global(.popup-description) {
      font-size: 0.75rem;
      -webkit-line-clamp: 2; /* Show only 2 lines on mobile */
      line-clamp: 2;
      max-height: 2.6rem;
    }
    
    :global(.popup-button) {
      padding: 0.3rem 0;
      font-size: 0.75rem;
    }
  }
  
  :global(.custom-popup .leaflet-popup-tip) {
    background-color: white;
  }
  
  :global(.popup-content) {
    display: flex;
    flex-direction: column;
  }
  
  :global(.popup-header) {
    background: #2563eb;
    color: white;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  }
  
  :global(.popup-title) {
    font-weight: 600;
    font-size: 0.95rem;
    margin: 0;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  
  :global(.popup-category-container) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 0.25rem;
  }
  
  :global(.popup-category) {
    color: rgba(255, 255, 255, 0.9);
    font-size: 0.8rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 70%;
  }
  
  :global(.popup-rating-pill) {
    display: flex;
    align-items: center;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 9999px;
    padding: 0.1rem 0.4rem;
    font-size: 0.75rem;
    font-weight: bold;
    color: white;
  }
  
  :global(.star-icon) {
    margin-right: 0.15rem;
    color: #ffca0c;
  }
  
  :global(.popup-description-container) {
    padding: 0.6rem 0.75rem;
    background: white;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  
  :global(.popup-description) {
    margin: 0;
    font-size: 0.8rem;
    line-height: 1.3;
    color: #4b5563;
    max-height: 3.9rem; /* 3 lines */
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
  }
  
  :global(.popup-button) {
    background: #2563eb;
    color: white;
    border: none;
    border-radius: 4px;
    padding: 0.4rem 0;
    font-size: 0.8rem;
    font-weight: 500;
    cursor: pointer;
    text-align: center;
    transition: background-color 0.2s;
  }
  
  :global(.popup-button:hover) {
    background: #1d4ed8;
  }
</style>