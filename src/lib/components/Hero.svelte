<script lang="ts">
    import { onMount } from 'svelte';
    let { content } = $props();
    
    // State for collapsed/expanded hero
    let isCollapsed = $state(false);
    const STORAGE_KEY = 'hero_collapsed';
    
    // Load user preference from localStorage on mount
    onMount(() => {
        if (typeof window !== 'undefined') {
            const savedState = localStorage.getItem(STORAGE_KEY);
            isCollapsed = savedState === 'true';
        }
    });
    
    // Toggle collapse state and save to localStorage
    function toggleCollapse() {
        isCollapsed = !isCollapsed;
        if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, isCollapsed.toString());
        }
    }

    // Feature guide definitions
    const features = [
        {
            icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
            title: 'Explore Cards',
            description: 'Browse all available locations'
        },
        {
            icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4',
            title: 'Interactive Map',
            description: 'View locations on the map'
        },
        {
            icon: 'M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z',
            title: 'Filters',
            description: 'Filter by category or features'
        },
        {
            icon: 'M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z',
            title: 'Favorites',
            description: 'Save places you like the most'
        }
    ];
</script>

<div class="py-6 md:py-8 bg-emerald-700 relative">
    <div class="container mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-3xl mx-auto">
            <div class="flex items-center justify-center relative">
                {#if content.icon && !isCollapsed}
                    <img src={content.icon} alt="" class="h-10 w-10 mx-auto mb-2" />
                {/if}
                
                <h1 class="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2">
                    {content.title}
                </h1>
                
                <!-- Collapse/Expand button -->
                <button 
                    class="absolute right-0 text-white/80 hover:text-white transition-colors"
                    on:click={toggleCollapse}
                    aria-label={isCollapsed ? 'Espandi' : 'Collassa'}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="w-5 h-5">
                        <path 
                            stroke-linecap="round" 
                            stroke-linejoin="round" 
                            stroke-width="2" 
                            d={isCollapsed 
                                ? 'M19 9l-7 7-7-7' 
                                : 'M5 15l7-7 7 7'} 
                        />
                    </svg>
                </button>
            </div>
            
            {#if !isCollapsed}
                {#if content.description}
                    <p class="mt-2 text-base sm:text-lg text-white/90 max-w-2xl mx-auto">
                        {content.description}
                    </p>
                {/if}
                
                <!-- Feature guide section -->
                <div class="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 max-w-3xl mx-auto">
                    {#each features as feature}
                        <div class="bg-white/10 backdrop-blur-sm rounded-lg p-3 md:p-4 text-white transition hover:bg-white/20">
                            <div class="mx-auto w-10 h-10 md:w-12 md:h-12 mb-2 md:mb-3 flex items-center justify-center">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" class="w-6 h-6 md:w-7 md:h-7">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d={feature.icon} />
                                </svg>
                            </div>
                            <h3 class="text-sm md:text-base font-medium text-white">
                                {feature.title}
                            </h3>
                            <p class="text-xs md:text-sm text-white/80 mt-1 hidden sm:block">
                                {feature.description}
                            </p>
                        </div>
                    {/each}
                </div>
                
                {#if content.ctaText}
                    <div class="mt-6">
                        <button class="px-5 py-2 bg-white text-emerald-700 font-medium rounded-md transition hover:bg-white/90">
                            {content.ctaText}
                        </button>
                    </div>
                {/if}
            {/if}
        </div>
    </div>
</div>

<style>
    .text-shadow-lg {
        text-shadow: 0 4px 8px rgba(0, 0, 0, 0.5);
    }
    
    .text-shadow-sm {
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
    }
</style>