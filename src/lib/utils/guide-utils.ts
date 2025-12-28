// Utility functions for guide and location processing

/**
 * Safe JSON parsing function that returns null on invalid JSON
 */
export function safeJsonParse(jsonString: string) {
  try {
    return JSON.parse(jsonString);
  } catch (e) {
    console.error('Error parsing JSON:', e);
    return null;
  }
}

/**
 * Extract location description from LLM data if available
 */
export function getLocationDescription(location: any) {
  return location.description || '';
}

/**
 * Extract amenities list from location data
 */
export function getLocationAmenities(location: any): string[] {
  
  const amenities: string[] = [];
  
  // Check if location has amenities
  if (!location.amenities) {
    return amenities;
  }
  
  // Handle amenities as an array
  if (Array.isArray(location.amenities)) {
    const result = location.amenities.map((amenity: string) => {
      if (typeof amenity === 'string' && (amenity.startsWith('has_') || amenity.startsWith('is_'))) {
        return amenity.replace(/^(has_|is_)/, '').replace(/_/g, ' ');
      }
      return amenity;
    });
    return result;
  }
  
  // Fallback to original logic for object-based amenities
  for (const key in location.amenities) {
    if (typeof key === 'string' && (key.startsWith('has_') || key.startsWith('is_'))) {
      const formattedKey = key.replace(/^(has_|is_)/, '').replace(/_/g, ' ');
      amenities.push(formattedKey);
    }
  }
  
  return amenities;
}

/**
 * Normalize a string for comparison (lowercase, trim, etc.)
 */
function normalizeString(str: string | null | undefined): string {
  if (!str) return '';
  return str.toString().trim().toLowerCase();
}

/**
 * Get filtered locations based on selected category, amenities, and favorite filter
 * This function filters locations based on category, amenities, and user's reactions
 * @param locations - Array of location objects
 * @param selectedCategory - Selected category filter
 * @param selectedAmenities - Selected amenities filter (string or array)
 * @param selectedFavoriteFilter - Selected favorite filter (All, Liked, Disliked)
 * @returns Filtered array of locations
 */
export function getFilteredLocations(
  locations: any[], 
  selectedCategory: string, 
  selectedAmenities: string | string[], 
  selectedFavoriteFilter: string = 'All'
) {
  if (!locations || locations.length === 0) return [];
  
  // Normalize the category for case-insensitive comparison
  const normalizedSelectedCategory = normalizeString(selectedCategory);
  
  // Handle both string and array inputs for backward compatibility
  const amenityFilters: string[] = (() => {
    // Case 1: No amenity filters if "All" is selected
    if (selectedAmenities === "All") return [];
    
    // Case 2: Array of amenities provided
    if (Array.isArray(selectedAmenities)) {
      // Filter out "All" and empty values, and normalize names
      return selectedAmenities
        .filter(amenity => amenity && amenity !== "All")
        .map(amenity => normalizeString(amenity));
    }
    
    // Case 3: Single amenity as string
    return selectedAmenities ? [normalizeString(selectedAmenities)] : [];
  })();
  
  // Apply filters
  const filteredResults = locations.filter(location => {
    // Skip locations without proper data
    if (!location) return false;
    
    // Apply favorite filter - ensure we're only using exact string equality to prevent undefined behavior
    // Console log to debug filtering issues with user reactions
    if (selectedFavoriteFilter === 'Liked') {
      // Migliorato il controllo per il filtro "Liked"
      // Controlla esplicitamente se userReaction è 'like'
      if (location.userReaction !== 'like') {
        return false;
      }
    }
    
    if (selectedFavoriteFilter === 'Disliked') {
      // Migliorato il controllo per il filtro "Disliked"
      // Controlla esplicitamente se userReaction è 'dislike'
      if (location.userReaction !== 'dislike') {
        return false;
      }
    }
    
    // Category filter - case insensitive comparison
    const categoryMatch = normalizedSelectedCategory === 'all' || 
                        normalizeString(location.category) === normalizedSelectedCategory;
    
    // Short circuit if category doesn't match
    if (!categoryMatch) return false;
    
    // No amenity filters, only category matters
    if (amenityFilters.length === 0) return true;
    
    // Apply amenity filters
    const locationAmenities = getLocationAmenities(location)
      .map(amenity => normalizeString(amenity));
      
    // Location must have ALL selected amenities (AND operation)
    return amenityFilters.every(amenity => locationAmenities.includes(amenity));
  });
  
  return filteredResults;
}

/**
 * Get all unique categories from locations
 */
export function getAllCategories(locations: any[]): string[] {
  
  const categories = new Set<string>();
  categories.add("All"); // Default option
  
  if (locations && locations.length > 0) {
    locations.forEach((location, index) => {
      try {
        
        // Check for category in new data structure first
        if (location.category) {
          categories.add(location.category);
        }
        // Fallback to old structure if needed
        else if (location.category) {
          categories.add(location.category);
        }
      } catch (e) {
        console.error('Error processing location category:', e);
      }
    });
  }
  
  const result = Array.from(categories);
  return result;
}

/**
 * Get amenities available for the selected category
 */
export function getAvailableAmenities(locations: any[], category: string): string[] {
  
  const amenitiesList = new Set<string>();
  amenitiesList.add("All"); // Default option
  
  if (locations && locations.length > 0) {
    // Filter locations by category first - case insensitive
    const categoryLocations = category === "All" 
      ? locations 
      : locations.filter(loc => {
          // Check for category in new data structure first
          const locationCategory = loc.category || loc.category;
          return normalizeString(locationCategory) === normalizeString(category);
        });
        
    // Get amenities from filtered locations
    categoryLocations.forEach((location, index) => {
      try {
        const locationAmenities = getLocationAmenities(location);
        
        if (locationAmenities && locationAmenities.length > 0) {
          locationAmenities.forEach(amenity => {
            amenitiesList.add(amenity);
          });
        }
      } catch (e) {
        console.error('Error processing location amenities:', e);
      }
    });
  }
  
  const result = Array.from(amenitiesList);
  return result;
}

// Types for locations and map elements
export interface LocationData {
  latitude: number;
  longitude: number;
  title?: string;
  address?: string;
  phone?: string;
  website?: string;
  cid?: string;
  review_rating?: number;
  review_count?: number;
}

export interface Location {
    cid?: string;
    phone?: string;
    title?: string;
    emails?: string;
    address?: string;
    website?: string;
    category?: string;
    latitude?: number;
    longitude?: number;
    created_at?: string;
    current_step?: number;
    review_count?: number;
    review_rating?: number;
    description?: string;
    amenities?: string[];
    userReaction?: 'like' | 'dislike';
}

export interface ExtendedMarker extends L.Marker {
  locationId?: string;
}

