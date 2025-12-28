<script lang="ts">
import { animate, stagger } from "motion";
import { onMount } from 'svelte';
import { guideAuth } from '$lib/stores/guideAuth';
import { registerEvent } from '$lib/functions/registerEvent';

// Split VALPICCOLA into letters for animation
const letters = "VALPICCOLA".split("");

// Authentication state
let isAuthenticated = false;
const unsubscribe = guideAuth.subscribe(state => {
  isAuthenticated = state.isAuthenticated;
});

// Handle logout click
function handleLogout() {
  // Register logout event before actually logging out
  registerEvent(
    window.location.pathname, 
    "guide_logout", 
    false, 
    {
      guide: window.location.pathname
    }
  );
  
  guideAuth.logout();
}

onMount(() => {
    // Animate letters
    const letterElements = document.querySelectorAll('.letter-ani');
    if (letterElements.length) {
    animate(
        letterElements,
        { 
        y: [20, 0],
        scale: [0.5, 1],
        opacity: [0, 1]
        },
        {
        duration: 0.1,
        delay: stagger(0.05),
        easing: "spring(1, 0.8, 0, 1.2)"
        }
    );
    }

    // Animate other elements
    const elements = document.querySelectorAll('.ani');
    if (elements.length) {
    animate(
        elements,
        { y: 0, opacity: 1 },
        { delay: stagger(0.8) }
    )
    }
    
    // Check auth status
    guideAuth.checkAuth();
    
    return () => {
      unsubscribe();
    };
});
</script>
  
<nav class="sticky top-0 left-0 right-0 z-50 transition-colors duration-300 ease-in-out bg-[#01668d] text-white">
  <div class="container mx-auto px-4 max-w-7xl">
    <div class="h-16 flex justify-between items-center">
      <!-- Logo -->
      <a href="/" class="flex items-center space-x-2">
        <img src="/logo.png" alt="Logo Valpiccola" class="w-6 h-6" />
        <span class="text-xl font-bold tracking-wide flex">
          {#each letters as letter}
            <span class="letter-ani inline-block">{letter}</span>
          {/each}
        </span>
      </a>
      
      <!-- Navigation links (middle) - for future use -->
      <div class="hidden md:flex justify-center items-center">
        <!-- Future navigation links -->
      </div>
      
      <!-- Right side - logout button -->
      <div class="flex items-center">
        {#if isAuthenticated}
          <button 
            on:click={handleLogout}
            class="flex items-center text-sm py-1 px-2 rounded-md transition-colors"
            title="Logout"
          >
            <img src="/logout-icon.png" alt="Logout" class="w-4 h-4 invert" />
          </button>
        {/if}
      </div>
    </div>
  </div>
</nav>

<style>
.letter-ani {
    opacity: 0;
    transform: translateY(20px);
}

.ani {
    opacity: 0;
    transform: translateY(20px);
}
</style>
