import { json } from '@sveltejs/kit';
import { PUBLIC_BACKEND_STRIPE_URL } from '$env/static/public';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const data = await request.json();
    const { email, guideUrl } = data;
    
    console.log('API: Processing authentication for guide:', guideUrl);
    
    // Verify access with backend API
    const response = await fetch(`${PUBLIC_BACKEND_STRIPE_URL}/verify-guide-access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        guideUrl,
        email
      })
    });
    
    if (!response.ok) {
      return json({ 
        success: false, 
        error: `Backend verification failed with status: ${response.status}` 
      }, { status: 401 });
    }
    
    const result = await response.json();
    const isAuthorized = result.isAuthorized || false;
    
    // If authorized, set authentication cookie
    if (isAuthorized) {
      // Set a cookie with authentication information
      const cookieOptions = {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 30 * 24 * 60 * 60 // Sempre 30 giorni
      };
      
      // Create a simple auth cookie
      cookies.set('guide_auth', JSON.stringify({
        email,
        slug: guideUrl,
        timestamp: Date.now()
      }), cookieOptions);
      
      return json({ 
        success: true, 
        isAuthorized, 
        email,
        rememberMe: true // Sempre true ora
      });
    } else {
      return json({ 
        success: false, 
        isAuthorized: false, 
        error: 'Not authorized for this guide' 
      }, { status: 401 });
    }
  } catch (err) {
    console.error('Error in guide auth API:', err);
    return json({ 
      success: false, 
      error: 'Server error during authentication' 
    }, { status: 500 });
  }
};