import { writable } from 'svelte/store';

// Safely check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

interface GuideAuthState {
  isAuthenticated: boolean;
  authorizedGuides: string[]; // Array di slug delle guide autorizzate
  currentGuide: string | null; // Guide attualmente visitata
}

function createGuideAuthStore() {
  const { subscribe, set, update } = writable<GuideAuthState>({
    isAuthenticated: false,
    authorizedGuides: [],
    currentGuide: null
  });

  // Utilizziamo sempre localStorage
  const STORAGE_KEY = 'guideAuthToken';
  
  return {
    subscribe,
    
    setAuthenticated: (value: boolean, guideSlug?: string) => {
      update(state => ({ 
        ...state, 
        isAuthenticated: value,
        currentGuide: guideSlug || state.currentGuide,
        authorizedGuides: value && guideSlug ? 
          [...new Set([...state.authorizedGuides, guideSlug])] : 
          state.authorizedGuides 
      }));
    },
    
    setCurrentGuide: (guideSlug: string) => {
      update(state => ({ ...state, currentGuide: guideSlug }));
    },
    
    isAuthorizedForGuide: (guideSlug: string) => {
      if (!isBrowser) return false;
      
      try {
        const savedAuth = localStorage.getItem(STORAGE_KEY);
        if (savedAuth) {
          const authData = JSON.parse(savedAuth);
          if (authData && authData.expires > Date.now() && 
              authData.guides && authData.guides.includes(guideSlug)) {
            return true;
          }
        }
      } catch (e) {
      }
      
      return false;
    },
    
    logout: () => {
      if (isBrowser) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (e) {
        }
      }
      
      set({ isAuthenticated: false, authorizedGuides: [], currentGuide: null });
    },
    
    checkAuth: (currentGuideSlug?: string) => {
      if (!isBrowser) return false;
      
      try {
        const savedAuth = localStorage.getItem(STORAGE_KEY);
        if (savedAuth) {
          const authData = JSON.parse(savedAuth);
          if (authData && authData.expires > Date.now()) {
            // Token valido
            const isAuthorizedForCurrentGuide = !currentGuideSlug || 
              (authData.guides && authData.guides.includes(currentGuideSlug));
            
            update(state => ({ 
              ...state, 
              isAuthenticated: true,
              authorizedGuides: authData.guides || [],
              currentGuide: currentGuideSlug || state.currentGuide
            }));
            
            return isAuthorizedForCurrentGuide;
          } else {
            // Token scaduto
            localStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch (e) {
      }
      
      // Nessuna autenticazione trovata
      update(state => ({ 
        ...state, 
        isAuthenticated: false,
        currentGuide: currentGuideSlug || state.currentGuide
      }));
      
      return false;
    },
    
    storeAuthData: (token: string, guideSlug: string, rememberMe = true) => {
      if (!isBrowser) return;
      
      try {
        const expiryTime = Date.now() + (30 * 24 * 60 * 60 * 1000); // 30 giorni sempre
        
        // Verifica se esistono guide già autorizzate
        let authorizedGuides: string[] = [guideSlug];
        const existingAuth = localStorage.getItem(STORAGE_KEY);
        
        if (existingAuth) {
          const authData = JSON.parse(existingAuth);
          if (authData?.guides) {
            authorizedGuides = [...new Set([...authData.guides, guideSlug])];
          }
        }
        
        // Salva i dati di autenticazione
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          token,
          guides: authorizedGuides,
          expires: expiryTime
        }));
        
        // Aggiorna lo store
        update(state => ({ 
          isAuthenticated: true,
          authorizedGuides,
          currentGuide: guideSlug
        }));
      } catch (e) {
      }
    }
  };
}

export const guideAuth = createGuideAuthStore();