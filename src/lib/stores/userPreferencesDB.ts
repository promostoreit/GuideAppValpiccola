import { writable } from 'svelte/store';
import { guideAuth } from './guideAuth';

// Type definitions
interface UserPreferencesState {
  likedLocations: Set<string>;
  dislikedLocations: Set<string>;
  isLoading: boolean;
  isLoggedIn: boolean;
  currentGuideSlug: string;
}

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

// Helper function to check if user is logged in
function checkIsLoggedIn(): boolean {
  if (!isBrowser) return false;
  
  // Use the same localStorage approach as guideAuth
  try {
    const STORAGE_KEY = 'guideAuthToken';
    const savedAuth = localStorage.getItem(STORAGE_KEY);
    if (savedAuth) {
      const authData = JSON.parse(savedAuth);
      if (authData && authData.expires > Date.now()) {
        return true;
      }
    }
  } catch (e) {
    console.error('Error checking login status:', e);
  }
  
  return false;
}

// Helper function to get the current guide slug
function getCurrentGuideSlug(): string {
  if (!isBrowser) return 'default';
  
  const pathParts = window.location.pathname.split('/');
  // Adjust based on your URL structure
  return pathParts[1] || 'default';
}

/**
 * Creates and manages user preferences for the guide using database storage
 */
function createUserPreferencesStore() {
  // Initialize state
  const initialState: UserPreferencesState = {
    likedLocations: new Set<string>(),
    dislikedLocations: new Set<string>(),
    isLoading: false,
    isLoggedIn: checkIsLoggedIn(),
    currentGuideSlug: getCurrentGuideSlug()
  };
  
  // Create the store
  const { subscribe, update, set } = writable<UserPreferencesState>(initialState);
  
  // Subscribe to guideAuth store to keep login status in sync
  if (isBrowser) {
    const unsubscribe = guideAuth.subscribe(authState => {
      update(state => ({
        ...state,
        isLoggedIn: authState.isAuthenticated
      }));
    });
  }
  
  /**
   * Save preference to database or locally if user is not authenticated
   */
  const saveToDatabase = async (locationId: string, action: 'like' | 'dislike' | 'unlike' | 'undislike') => {
    if (!isBrowser) return;
    
    try {
      const requestBody = {
        locationId,
        action,
        guideSlug: getCurrentGuideSlug()
      };

      const response = await fetch('/api/user-preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        credentials: 'same-origin' // Include cookies for auth
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('❌ Failed to save preference to database:', error);
        // Continue with the local operation - we'll still update the UI
        // even if the server operation failed
      } else {
        const result = await response.json();
        
        // If the server indicates we're in local-only mode, it's not an error.
        // This just means the user isn't logged in, but their preferences are 
        // still being tracked locally in the store.
        // Handle local-only mode silently
      }
    } catch (error) {
      console.error('❌ Error saving to database:', error);
      // Continue with the local operation even if the server request failed
    }
  };
  
  /**
   * Load preferences from database
   */
  const loadFromDatabase = async () => {
    if (!isBrowser) return;
    update(state => ({ ...state, isLoading: true }));
    
    try {
      
      const response = await fetch('/api/user-preferences', {
        credentials: 'same-origin' // Include cookies for auth
      });
      
      if (response.ok) {
        const data = await response.json();
        
        update(state => {
          state.likedLocations = new Set(data.likedLocations || []);
          state.dislikedLocations = new Set(data.dislikedLocations || []);
          state.isLoading = false;
          return state;
        });
      } else {
        const errorData = await response.text();
        console.error('❌ Error loading preferences:', errorData);
        update(state => ({ ...state, isLoading: false }));
      }
    } catch (error) {
      console.error('❌ Error loading from database:', error);
      update(state => ({ ...state, isLoading: false }));
    }
  };
  
  // Try to load from database on store initialization if the user is logged in
  if (isBrowser && checkIsLoggedIn()) {
    loadFromDatabase();
  }
  
  return {
    subscribe,
    
    /**
     * Check if a location is liked
     */
    isLocationLiked: (locationId: string): boolean => {
      // This is a synchronous function, so we need to use the local store state
      let result = false;
      
      // Create a one-time subscription to get the current state
      subscribe(state => {
        result = state.likedLocations.has(locationId);
      })();
      
      return result;
    },
    
    /**
     * Check if a location is disliked
     */
    isLocationDisliked: (locationId: string): boolean => {
      // This is a synchronous function, so we need to use the local store state
      let result = false;
      
      // Create a one-time subscription to get the current state
      subscribe(state => {
        result = state.dislikedLocations.has(locationId);
      })();
      
      return result;
    },
    
    /**
     * Set like status for a location
     */
    likeLocation: (locationId: string) => {
      update(state => {
        const wasLiked = state.likedLocations.has(locationId);
        
        if (wasLiked) {
          // If already liked, unlike it
          state.likedLocations.delete(locationId);
          saveToDatabase(locationId, 'unlike');
        } else {
          // Add to liked and remove from disliked if it's there
          state.likedLocations.add(locationId);
          state.dislikedLocations.delete(locationId);
          saveToDatabase(locationId, 'like');
        }
        
        return state;
      });
    },
    
    /**
     * Set dislike status for a location
     */
    dislikeLocation: (locationId: string) => {
      update(state => {
        const wasDisliked = state.dislikedLocations.has(locationId);
        
        if (wasDisliked) {
          // If already disliked, remove dislike
          state.dislikedLocations.delete(locationId);
          saveToDatabase(locationId, 'undislike');
        } else {
          // Add to disliked and remove from liked if it's there
          state.dislikedLocations.add(locationId);
          state.likedLocations.delete(locationId);
          saveToDatabase(locationId, 'dislike');
        }
        
        return state;
      });
    },
    
    /**
     * Refresh preferences from the database
     */
    refreshFromDatabase: () => {
      loadFromDatabase();
    },
    
    /**
     * Clear all preferences (for the current guide)
     */
    clearAll: () => {
      update(state => {
        const wasLoggedIn = state.isLoggedIn;
        state.likedLocations.clear();
        state.dislikedLocations.clear();
        
        // This would require another API endpoint to clear all preferences
        // For now, just silently skip database clearing
        // if user is logged in
        
        return state;
      });
    }
  };
}

export const userPreferences = createUserPreferencesStore();
