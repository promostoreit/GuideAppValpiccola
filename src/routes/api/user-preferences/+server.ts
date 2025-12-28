import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '$lib/dbSqlite';

// Helper to get user email from session
function getUserEmail(request: Request) {
  // Extract email from guide_auth cookie
  const cookies = request.headers.get('cookie') || '';
  console.log('🍪 Cookie header:', cookies);
  
  // Look for guide_auth cookie which contains the email
  const guideAuthMatch = cookies.match(/guide_auth=([^;]+)/);
  let email = null;
  
  if (guideAuthMatch) {
    try {
      const authData = JSON.parse(decodeURIComponent(guideAuthMatch[1]));
      email = authData.email || null;
      console.log('API: User authorized via cookie for guide:', authData.slug);
    } catch (e) {
      console.error('Error parsing guide_auth cookie:', e);
    }
  }
  
  console.log('👤 User email extracted from cookies:', email);
  
  // If no email found but still want to support likes/dislikes,
  // consider returning a fallback like 'anonymous-user'
  // or use local storage instead of database for non-authenticated users
  return email;
}

// Helper to get the current guide slug from the request
function getGuideSlug(request: Request) {
  // Extract guide slug from referrer or some other method
  // This is a placeholder - replace with your actual method
  const url = new URL(request.headers.get('referer') || '');
  const pathParts = url.pathname.split('/');
  return pathParts[1] || 'default'; // Adjust based on your URL structure
}

export const GET: RequestHandler = async ({ request }) => {
  const email = getUserEmail(request);
  const guideSlug = getGuideSlug(request);
  
  try {
    // Get database connection
    const db = await getDb();
    
    // Query user preferences from the database
    const stmt = db.prepare(`
      SELECT location_id, is_liked 
      FROM user_location_preferences 
      WHERE email = ? AND guide_slug = ?
    `);
    
    const rows = stmt.all(email, guideSlug) as {location_id: string, is_liked: number}[];
    
    // Format the results
    const likedLocations = rows.filter(row => row.is_liked === 1).map(row => row.location_id);
    const dislikedLocations = rows.filter(row => row.is_liked === 0).map(row => row.location_id);
    
    return json({ likedLocations, dislikedLocations });
  } catch (error) {
    console.error('Error fetching user preferences:', error);
    return json({ error: 'Failed to fetch preferences' }, { status: 500 });
  }
};

export const POST: RequestHandler = async ({ request }) => {
  console.log('📝 POST request received to /api/user-preferences');
  const email = getUserEmail(request);
  
  // If user is not authenticated, return success but handle preferences locally
  if (!email) {
    console.log('👤 User not authenticated, preferences will be stored locally');
    try {
      const requestBody = await request.json();
      console.log('📦 Request body:', JSON.stringify(requestBody));
      
      // Just return success, the client will handle local storage
      return json({ 
        success: true, 
        message: 'Preferences stored locally only',
        localOnly: true 
      });
    } catch (error) {
      console.error('Error processing request:', error);
      return json({ error: 'Failed to process request' }, { status: 400 });
    }
  }

  try {
    const requestBody = await request.json();
    console.log('📦 Request body:', JSON.stringify(requestBody));
    
    const { locationId, action, guideSlug = getGuideSlug(request) } = requestBody;
    console.log(`🔍 Processing: locationId=${locationId}, action=${action}, guideSlug=${guideSlug}`);
    
    if (!locationId || !['like', 'dislike', 'unlike', 'undislike'].includes(action)) {
      console.log('❌ Invalid parameters:', { locationId, action });
      return json({ error: 'Invalid parameters' }, { status: 400 });
    }
    
    // Determine is_liked value based on action
    let isLiked: number | undefined;
    if (action === 'like') isLiked = 1;
    else if (action === 'dislike') isLiked = 0;
    
    console.log(`👍 isLiked value determined: ${isLiked}`);
    
    
    // Get database connection
    const db = await getDb();

    // For unlike/undislike, we'll delete the record
    if (action === 'unlike' || action === 'undislike') {
      console.log('🗑️ Deleting preference record:', { email, guideSlug, locationId });
      const deleteStmt = db.prepare(`
        DELETE FROM user_location_preferences
        WHERE email = ? AND guide_slug = ? AND location_id = ?
      `);
      try {
        const result = deleteStmt.run(email, guideSlug, locationId);
        console.log('✅ Delete operation result:', result);
      } catch (dbError) {
        console.error('❌ Database delete error:', dbError);
        throw dbError;
      }
      
      return json({ success: true });
    }
    
    // Insert or update the preference
    console.log('💾 Saving preference:', { email, guideSlug, locationId, isLiked });
    const stmt = db.prepare(`
      INSERT INTO user_location_preferences (email, guide_slug, location_id, is_liked)
      VALUES (?, ?, ?, ?)
      ON CONFLICT (email, guide_slug, location_id) 
      DO UPDATE SET is_liked = ?, updated_at = CURRENT_TIMESTAMP
    `);
    
    try {
      const result = stmt.run(email, guideSlug, locationId, isLiked, isLiked);
      console.log('✅ Insert/update operation result:', result);
    } catch (dbError) {
      console.error('❌ Database save error:', dbError);
      throw dbError;
    }
    
    return json({ success: true });
  } catch (error) {
    console.error('Error updating user preference:', error);
    return json({ error: 'Failed to update preference' }, { status: 500 });
  }
};
