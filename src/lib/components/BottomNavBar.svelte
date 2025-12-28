<script lang="ts">
  // Definiamo un tipo per le sezioni visualizzabili
  export let activeSection: 'cards' | 'filters' | 'map' = 'cards';
  
  // Funzione per cambiare la sezione attiva
  function setActiveSection(section: 'cards' | 'filters' | 'map') {
    activeSection = section;
  }
</script>

<div class="fixed bottom-0 left-0 right-0 shadow-lg border-t border-gray-200 z-50 bg-white">
  <div class="flex items-center justify-between p-2">
    <!-- Pulsante per le carte -->
    <button 
      on:click={() => setActiveSection('cards')}
      class="flex flex-col items-center justify-center w-1/3 p-2 {activeSection === 'cards' ? 'text-primary font-bold' : 'text-gray-500'}"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9h4m-2-2v4" />
      </svg>
      <span class="text-xs mt-1">List</span>
    </button>

    <!-- Pulsante per i filtri -->
    <button 
      on:click={() => setActiveSection('filters')}
      class="flex flex-col items-center justify-center w-1/3 p-2 {activeSection === 'filters' ? 'text-primary font-bold' : 'text-gray-500'}"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
      </svg>
      <span class="text-xs mt-1">Filters</span>
    </button>

    <!-- Pulsante per la mappa -->
    <button 
      on:click={() => setActiveSection('map')}
      class="flex flex-col items-center justify-center w-1/3 p-2 {activeSection === 'map' ? 'text-primary font-bold' : 'text-gray-500'}"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
      <span class="text-xs mt-1">Map</span>
    </button>
  </div>
</div>
