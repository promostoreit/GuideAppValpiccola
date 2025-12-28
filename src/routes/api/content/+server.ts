import { json } from '@sveltejs/kit';
import { PUBLIC_BACKEND_STRIPE_URL } from '$env/static/public';
import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import fs from 'fs';
import path from 'path';
import { getDb } from '$lib/dbSqlite'; // Importiamo la connessione al database SQLite
import { getGuideData } from '$lib/dbPostgres'; // Importiamo la funzione per ottenere i dati delle guide da PostgreSQL

export const GET: RequestHandler = async ({ url, cookies }) => {
  const slug = url.searchParams.get('slug');
  
  if (!slug) {
    return json({ success: false, error: 'Slug is required' }, { status: 400 });
  }
  
  try {
    let isAuthorized = false;
    let email = null;
    let rememberMe = false;
    
    // Check for authentication cookie
    const authCookie = cookies.get('guide_auth');
    
    if (authCookie) {
      try {
        const authData = JSON.parse(authCookie);
        email = authData.email;
        
        // Verifica se il cookie è valido per questa guida specifica
        const cookieSlug = authData.slug;
        if (cookieSlug && cookieSlug === slug) {
          isAuthorized = true;
          console.log('API: User authorized via cookie for guide:', slug);
        } else {
          console.log('API: Cookie slug mismatch or missing:', { cookieSlug, requestedSlug: slug });
        }
      } catch (e) {
        console.error('API: Error parsing auth cookie:', e);
      }
    }
    
    // If not authorized, return error
    if (!isAuthorized) {
      return json({
        success: false,
        error: 'Not authorized',
        needsLogin: true
      }, { status: 401 });
    }
    
    // Recupero dei dati della guida dal database PostgreSQL invece che dai file JSON locali
    let allLocations;
    let title = '';
    try {
      // Estrai l'ultima parte dello slug che contiene il nome della destinazione
      const slugParts = slug.split('/');
      const lastSlugSegment = slugParts[slugParts.length - 1];
      
      // Richiediamo i dati dalla guida al database PostgreSQL
      console.log('API: Fetching guide data from PostgreSQL for destination:', lastSlugSegment);
      const guideData = await getGuideData(lastSlugSegment);
      
      // Estrai le locations
      allLocations = guideData;
      
      // Genera il titolo della guida
      const titleSlug = lastSlugSegment.replace(/-/g, ' ');
      title = titleSlug
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') + ' Digital Guide';
    } catch (err) {
      console.error('API: Error fetching guide data from PostgreSQL:', err);
      allLocations = [];
    }

    const content = {
      title: title
    }
    
    // Recupera le preferenze dell'utente per questa guida
    let userPreferences: Record<string, { liked: boolean, timestamp: string }> = {};
    try {
      const db = await getDb();
      
      // Ottiene le preferenze usando SQLite
      const preferences = db.prepare(`
        SELECT location_id, is_liked, updated_at
        FROM user_location_preferences
        WHERE email = ? AND guide_slug = ?
      `).all(email, slug);
      
      // Trasforma il risultato in un oggetto più facilmente utilizzabile
      preferences.forEach((row: { location_id: string, is_liked: number, updated_at: string }) => {
        userPreferences[row.location_id] = {
          liked: !!row.is_liked, // Converti intero in booleano
          timestamp: row.updated_at
        };
      });
    } catch (err: any) {
      console.error('API: Error fetching user preferences:', err);
      // Non blocchiamo la risposta se ci sono errori nel recupero delle preferenze
    }
    
    return json({
      success: true,
      data: {
        allLocations,
        content: content,
        preferences: userPreferences,
        auth: {
          email,
          isAuthorized,
          rememberMe,
          timestamp: Date.now()
        }
      }
    });
  } catch (err) {
    console.error('API: Query error:', err);
    return json({ 
      success: false, 
      error: 'Error retrieving guide data' 
    }, { status: 500 });
  }
};
