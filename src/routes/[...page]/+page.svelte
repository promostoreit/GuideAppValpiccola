<script lang="ts">
  import { onMount, onDestroy } from 'svelte'; 
  import { page } from '$app/stores';
  import Header from '$lib/components/Header.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import FilterBar from '$lib/components/FilterBar.svelte';
  import InteractiveMap from '$lib/components/InteractiveMap.svelte';
  import LocationsList from '$lib/components/LocationsList.svelte';
  import LoginForm from '$lib/components/LoginForm.svelte';
  import BottomNavBar from '$lib/components/BottomNavBar.svelte';
  import { registerEvent } from '$lib/functions/registerEvent';
  import { sendTelegramMessage } from '$lib/functions/telegram_message_sender';
  import { 
    getFilteredLocations, 
    getAvailableAmenities,
    type Location 
  } from '$lib/utils/guide-utils';
  import { guideAuth } from '$lib/stores/guideAuth';
  import { userPreferences } from '$lib/stores/userPreferencesDB';
 
  interface PageData {
    locations: Location[];
    content: any;
    auth?: {
      email: string;
      isAuthorized: boolean;
      rememberMe: boolean;
      timestamp: number;
    };
  }
  
  // Non utilizzeremo più i dati precaricati dal server
  // ma li caricheremo direttamente tramite API
  let data: PageData | null = null;
  let loading = true;
  let error: string | null = null;
  let needsLogin = false;
  
  // Safely get data with null checks
  $: content = data?.content || {};
  
  // Login state
  let isAuthenticated = false;
  let isAuthorized = false;
  let currentGuideSlug = '';
  
  // Track session data for return visits
  let sessionStart = Date.now();
  let lastActive = Date.now();
  
  // Check if login form should be shown, either because needsLogin is true or not authenticated/authorized
  $: shouldShowLoginForm = needsLogin || !isAuthenticated || !isAuthorized;
  
  // State variables with proper types
  let activeLocationId: string | null = null;
  let isMapExpanded = true;
  let selectedCategory = "All";
  let selectedAmenity = "All"; // Add this back for component bindings
  let selectedAmenities: string[] = [];
  let selectedFavoriteFilter = "All"; // Aggiunto per gestire il filtro delle preferenze
  let expandedCards: string[] = [];
  
  // Nuova variabile per gestire la sezione attualmente visibile
  let activeSection: 'cards' | 'filters' | 'map' = 'cards';
  let filteredLocations: Location[] = [];
  let locations: Location[] = [];
  
  // Reactively update locations when data changes
  $: locations = data?.allLocations?.locations || [];
  
  // Apply user reactions to locations before filtering
  // The additional $userPreferences dependency ensures this updates when preferences change
  $: locationsWithReactions = $userPreferences && locations.map(location => {
    // Create a shallow copy of the location
    const locationCopy = { ...location };
    
    // Get the location ID
    const locationId = locationCopy.cid || '';
    
    // Add userReaction property based on user preferences
    if ($userPreferences.likedLocations.has(locationId)) {
      locationCopy.userReaction = 'like';
    } else if ($userPreferences.dislikedLocations.has(locationId)) {
      locationCopy.userReaction = 'dislike';
    } else {
      locationCopy.userReaction = undefined;
    }
    
    return locationCopy;
  });
  
  // Simplify the reactive filtering by directly using selectedAmenities and selectedFavoriteFilter
  $: filteredLocations = getFilteredLocations(locationsWithReactions, selectedCategory, selectedAmenities, selectedFavoriteFilter);
  
  // Reset amenity selection when category changes if the amenities aren't available in new category
  $: if (selectedCategory) {
    // Use the guide-utils version instead of local implementation
    const availableAmenities = getAvailableAmenities(locations, selectedCategory);
    
    // Filter out amenities that are no longer available in the new category
    selectedAmenities = selectedAmenities.filter(amenity => 
      amenity === "All" || availableAmenities.includes(amenity)
    );
    
    // If all amenities were filtered out, reset to "All"
    if (selectedAmenities.length === 0 && availableAmenities.length > 1) {
      selectedAmenities = ["All"];
    }
  }
  
  // Define interface for mapRef to include the methods we know exist
  interface MapComponent {
    highlightLocation: (locationId: string) => void;
    updateMapMarkers: () => void;
    findUserLocation: () => void;
  }
  
  let mapRef: MapComponent | null = null;
  
  // Function to view location on map
  function viewLocationOnMap(locationId: string): void {
    activeLocationId = locationId;
    
    // Ensure map is expanded
    if (!isMapExpanded) {
      isMapExpanded = true;
      
      // Give map time to initialize before trying to focus on the location
      setTimeout(() => {
        if (mapRef) {
          mapRef.highlightLocation(locationId);
        }
      }, 500);
    } else if (mapRef) {
      mapRef.highlightLocation(locationId);
    }
  }
  
  // Check authentication status
  const unsubscribe = guideAuth.subscribe(state => {
    // Track authentication state changes
    const previousAuthState = isAuthenticated;
    const previousAuthzState = isAuthorized;
    
    isAuthenticated = state.isAuthenticated;
    
    // Also check if authorized for this specific guide
    if (currentGuideSlug) {
      isAuthorized = state.authorizedGuides.includes(currentGuideSlug);
      
      // Track authentication and authorization status changes
      if (previousAuthState !== isAuthenticated || previousAuthzState !== isAuthorized) {
        registerEvent(
          window.location.pathname,
          "guide_auth_state_change",
          true,
          {
            guide: currentGuideSlug,
            is_authenticated: isAuthenticated,
            is_authorized: isAuthorized,
            auth_change: !previousAuthState && isAuthenticated ? 'logged_in' : 
                        previousAuthState && !isAuthenticated ? 'logged_out' : 
                        !previousAuthzState && isAuthorized ? 'gained_authorization' : 
                        previousAuthzState && !isAuthorized ? 'lost_authorization' : 'unknown'
          }
        );
      }
      
      // Se lo stato di autenticazione è cambiato, ricaricare i dati
      if (isAuthorized && loading === false) {
        fetchGuideData();
      }
    }
  });
  
  // Funzione per autenticare l'utente
  async function authenticateUser(email: string, rememberMe: boolean) {
    loading = true;
    error = null;
    
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          guideUrl: currentGuideSlug,
          rememberMe
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.isAuthorized) {
        // Autenticazione riuscita, aggiorniamo lo store
        guideAuth.storeAuthData('auth-token', currentGuideSlug, rememberMe);
        guideAuth.setAuthenticated(true, currentGuideSlug);
        
        // Track successful authentication
        registerEvent(
          window.location.pathname,
          "guide_authentication_success",
          true,
          {
            guide: currentGuideSlug,
            remember_me: rememberMe
          }
        );
        
        // Carica le preferenze dell'utente dal database dopo il login
        userPreferences.refreshFromDatabase();
        
        // Ora carichiamo i dati della guida
        fetchGuideData();
      } else {
        // Autenticazione fallita
        error = result.error || 'Autenticazione fallita';
        needsLogin = true;
        
        // Track failed authentication
        registerEvent(
          window.location.pathname,
          "guide_authentication_failure",
          true,
          {
            guide: currentGuideSlug,
            error_message: error
          }
        );
        
        // Invia notifica Telegram per l'autenticazione fallita
        sendTelegramMessage(`Autenticazione fallita per la guida: ${currentGuideSlug}. Email: ${email}. Errore: ${error}`);
      }
    } catch (e) {
      console.error('Errore durante l\'autenticazione:', e);
      error = 'Errore di comunicazione con il server';
      needsLogin = true;
      
      // Track authentication error
      registerEvent(
        window.location.pathname,
        "guide_authentication_error",
        true,
        {
          guide: currentGuideSlug,
          error_type: 'communication_error'
        }
      );
      
      // Invia notifica Telegram per l'errore di comunicazione
      sendTelegramMessage(`Errore di comunicazione nel login della guida: ${currentGuideSlug}. Dettagli: ${e}`);
    } finally {
      loading = false;
    }
  }
  
  // Funzione per recuperare i dati della guida
  async function fetchGuideData() {
    loading = true;
    error = null;
    
    try {
      // Track guide content loading start
      registerEvent(
        window.location.pathname,
        "guide_content_loading",
        false,
        {
          guide: currentGuideSlug
        }
      );
      
      const response = await fetch(`/api/content?slug=${encodeURIComponent(currentGuideSlug)}`);

      const result = await response.json();
      
      if (result.success) {
      
        // Dati recuperati con successo
        data = result.data;
        needsLogin = false;
        
        // Track guide content loaded successfully
        registerEvent(
          window.location.pathname,
          "guide_content_loaded",
          false,
          {
            guide: currentGuideSlug,
            locations_count: result.data?.base?.locations?.length || 0
          }
        );
        
        // Aggiorna lo stato di autenticazione se necessario
        if (data.auth?.isAuthorized) {
          isAuthorized = true;
        }
      } else {
        // Errore nel recupero dei dati o autenticazione fallita
        error = result.error || 'Errore nel recupero dei dati';
        needsLogin = result.needsLogin || false;
        
        // Track guide content loading error
        registerEvent(
          window.location.pathname,
          "guide_content_error",
          false,
          {
            guide: currentGuideSlug,
            error: error,
            needs_login: needsLogin
          }
        );
      }
    } catch (e) {
      console.error('Errore durante il recupero dei dati:', e);
      error = 'Errore di comunicazione con il server';
      needsLogin = true;
      
      // Track guide content loading error
      registerEvent(
        window.location.pathname,
        "guide_content_error",
        false,
        {
          guide: currentGuideSlug,
          error: 'communication_error'
        }
      );
    } finally {
      loading = false;
    }
  }
  
  // Callback per il form di login
  function handleLogin(event: CustomEvent) {
    const { email } = event.detail;
    // rememberMe è sempre true ora
    authenticateUser(email, true);
  }
  
  // Track user activity
  function updateUserActivity() {
    const now = Date.now();
    const timeSinceLastActive = now - lastActive;
    
    // If user was inactive for more than 5 minutes, consider it a return visit
    if (timeSinceLastActive > 5 * 60 * 1000) {
      registerEvent(
        window.location.pathname, 
        "guide_return_after_inactivity", 
        false, 
        {
          guide: currentGuideSlug,
          inactive_time_minutes: Math.round(timeSinceLastActive / (60 * 1000)),
          session_duration_minutes: Math.round((now - sessionStart) / (60 * 1000))
        }
      );
    }
    
    lastActive = now;
  }
  
  // Setup event listeners for user activity tracking
  function setupActivityTracking() {
    if (typeof window !== 'undefined') {
      ['click', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(eventType => {
        window.addEventListener(eventType, updateUserActivity, { passive: true });
      });
      
      // Check for visibility changes (tab switching)
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          updateUserActivity();
        }
      });
    }
  }
  
  // Clean up event listeners
  function cleanupActivityTracking() {
    if (typeof window !== 'undefined') {
      ['click', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(eventType => {
        window.removeEventListener(eventType, updateUserActivity);
      });
      
      document.removeEventListener('visibilitychange', updateUserActivity);
    }
  }
  
  onMount(() => {

    // Get the current guide slug from the URL path
    currentGuideSlug = $page.url.pathname;
    
    // Track guide page visit
    registerEvent(
      currentGuideSlug, 
      "guide_page_visit", 
      true, 
      {
        guide: currentGuideSlug
      }
    );
    
    // Set the current guide in the store
    guideAuth.setCurrentGuide(currentGuideSlug);
    
    // Check if the user is already authenticated for this specific guide
    const isAuth = guideAuth.checkAuth(currentGuideSlug);
    isAuthorized = isAuth;
    
    // Setup activity tracking for return visits
    setupActivityTracking();      // Fetch data if already authorized
      if (isAuth) {
        // Track return visit with saved authentication
        registerEvent(
          currentGuideSlug, 
          "guide_return_with_auth", 
          true, 
          {
            guide: currentGuideSlug
          }
        );
        
        // Carica le preferenze dell'utente dal database
        userPreferences.refreshFromDatabase();
        
        fetchGuideData();
      } else {
      // Not authenticated, show login form
      loading = false;
      needsLogin = true;
      
      // Track new visit requiring authentication
      registerEvent(
        currentGuideSlug,
        "guide_new_visit",
        false,
        {
          guide: currentGuideSlug
        }
      );
    }
  });
  
  onDestroy(() => {
    unsubscribe();
    cleanupActivityTracking();
    
    // Track guide page exit 
    registerEvent(
      currentGuideSlug, 
      "guide_page_exit",
      false, 
      {
        guide: currentGuideSlug,
        session_duration_minutes: Math.round((Date.now() - sessionStart) / (60 * 1000))
      }
    );
  });
</script>

<Header />

{#if loading}
  <div class="py-12 bg-blue-high">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="text-center">
        <h1 class="text-3xl font-bold text-gray-900">Loading...</h1>
        <p class="mt-3 text-lg text-gray-500">We are fetching the guide data</p>
      </div>
    </div>
  </div>
{:else if error}
  <div class="py-12 bg-blue-high">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="text-center">
        <h1 class="text-3xl font-bold text-red-600">Errore</h1>
        <p class="mt-3 text-lg text-gray-500">{error}</p>
      </div>
    </div>
  </div>
{/if}

{#if shouldShowLoginForm}
<div class="py-12 bg-blue-high/90">
  <LoginForm 
    title="Login to Valpiccola's digital guide"
    subtitle="Insert your email to access the guide"
    guideSlug={currentGuideSlug}
    on:login={handleLogin}
  />
</div>
{:else if !loading && !error}
  <div class="bg-gray-light min-h-screen pb-32" id="exploreMap">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <!-- Area dinamica che mostra i contenuti in base alla sezione attiva -->
        <!-- Filtri - visibili solo quando la sezione attiva è 'filters' -->
        {#if activeSection === 'filters'}
          <FilterBar
            {locations}
            bind:selectedCategory
            bind:selectedAmenity
            bind:selectedAmenities
            bind:selectedFavoriteFilter
          />
        {/if}
        
        <!-- Mappa - visibile solo quando la sezione attiva è 'map' -->
        {#if activeSection === 'map'}
          <div class="grid grid-cols-1 lg:grid-cols-1 gap-8 mt-4">
            <div class="relative h-[calc(100vh-160px)]">
              <InteractiveMap
                bind:this={mapRef}
                {locations}
                {filteredLocations}
                {activeLocationId}
                isFullscreenMode={true}
              />
            </div>
          </div>
        {/if}

        <!-- Elenco carte - visibile solo quando la sezione attiva è 'cards' -->
        {#if activeSection === 'cards'}
          <div class="bg-gray-light min-h-screen pt-4">
            <LocationsList 
              {filteredLocations}
              {selectedCategory}
              {selectedAmenity}
              {selectedAmenities}
              bind:expandedCards
              onViewMap={viewLocationOnMap}
            />
          </div>
        {/if}
      
      <!-- Barra di navigazione inferiore -->
      <BottomNavBar bind:activeSection />
    </div>
  </div>
{/if}

{#if shouldShowLoginForm}
  <Footer />
{/if}
