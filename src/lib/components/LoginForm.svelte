<script lang="ts">
  import { onMount } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  import { guideAuth } from '$lib/stores/guideAuth';
  import { registerEvent } from '$lib/functions/registerEvent';
  
  export let title = 'Login to access the guide';
  export let subtitle = 'Insert your email address to access exclusive content';
  export let guideSlug: string;
  
  let email = '';
  let isLoading = false;
  let errorMessage = '';
  let successMessage = '';
  let checkingAuth = true; // Nuovo stato per verificare l'autenticazione iniziale
  let isAuthorized = false; // Stato di autorizzazione
  
  // Event dispatcher per inviare eventi al componente principale
  const dispatch = createEventDispatcher();
  
  function handleSubmit() {
    if (!email) {
      errorMessage = 'Inserisci un indirizzo email';
      return;
    }
    
    // Resetta gli stati
    isLoading = true;
    errorMessage = '';
    successMessage = '';
    
    // Register login attempt event
    registerEvent(
      window.location.pathname,
      "guide_login_attempt",
      true, 
      {
        guide: guideSlug,
        email_domain: email.split('@')[1]
      }
    );
    
    // Emetti l'evento di login che verrà gestito dal componente principale
    // Ora rememberMe è sempre true di default
    dispatch('login', { email, rememberMe: true });
  }
  
  // Aggiorna UI basato su props
  export function setError(message) {
    errorMessage = message;
    isLoading = false;
    
    // Register login failure event
    registerEvent(
      window.location.pathname,
      "guide_login_failure",
      false,
      {
        guide: guideSlug,
        error: message
      }
    );
  }
  
  export function setSuccess(message) {
    successMessage = message;
    isLoading = false;
    
    // Register login success event
    registerEvent(
      window.location.pathname,
      "guide_login_success",
      true,
      {
        guide: guideSlug
      }
    );
  }
  
  export function setLoading(loading) {
    isLoading = loading;
  }
  
  // Controllo iniziale dell'autenticazione prima del rendering
  function checkAuthentication() {
    // Verifica se l'utente è già autenticato per questa guida
    isAuthorized = guideAuth.isAuthorizedForGuide(guideSlug);
    if (isAuthorized) {
      guideAuth.setAuthenticated(true, guideSlug);
      // Segnala al componente genitore che l'utente è già autenticato
      dispatch('authorized', { isAuthorized: true });
      
      // Register return visit event
      registerEvent(
        window.location.pathname,
        "guide_return_visit",
        true, 
        {
          guide: guideSlug
        }
      );
    }
    checkingAuth = false;
  }
  
  // Verifica subito se siamo in un ambiente browser
  if (typeof window !== 'undefined') {
    checkAuthentication();
  } else {
    // Se siamo in SSR, imposteremo checkingAuth = false nell'onMount
    onMount(() => {
      checkAuthentication();
    });
  }
</script>

{#if !checkingAuth && !isAuthorized}
  <div class="max-w-md mx-auto bg-white p-6 rounded-lg shadow-lg my-8 w-5/6">
    <h2 class="text-2xl font-bold mb-2 text-center text-gray-800">{title}</h2>
    <p class="text-center text-gray-600 mb-6">{subtitle}</p>
    
    {#if errorMessage}
      <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
        {errorMessage}
      </div>
    {/if}
    
    {#if successMessage}
      <div class="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
        {successMessage}
      </div>
    {/if}
    
    <form on:submit|preventDefault={handleSubmit} class="space-y-4">
      <div>
        <label for="email" class="block text-sm font-medium text-gray-700">Email Address</label>
        <input 
          type="email" 
          id="email" 
          name="email"
          bind:value={email} 
          class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      
      <div>
        <button 
          type="submit" 
          disabled={isLoading}
          class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-high/80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {#if isLoading}
            <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Loading...
          {:else}
            Login
          {/if}
        </button>
      </div>
    </form>
  </div>
{:else if checkingAuth}
  <!-- Mostrato durante il controllo dell'autenticazione -->
  <div class="max-w-md mx-auto p-6 my-8 text-center">
    <svg class="animate-spin h-8 w-8 mx-auto text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  </div>
{/if}