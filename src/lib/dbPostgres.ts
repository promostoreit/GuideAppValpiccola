// filepath: /Users/roberto/Code/Valpiccola/WebGuide/src/lib/dbPostgres.ts
import { browser } from '$app/environment';
import { PUBLIC_ENV } from '$env/static/public';
import { SECRET_DB_USER, SECRET_DB_PASSWORD, SECRET_DB_HOST, SECRET_DB_PORT, SECRET_DB_NAME } from '$env/static/private';

// Import postgres (not pg) client
import postgres from 'postgres';

// Connection configuration
let sql: ReturnType<typeof postgres> | null = null;

/**
 * Initializes and returns a PostgreSQL connection
 */
export async function getPostgresConnection() {
  if (browser) {
    throw new Error('Database operations are not available in the browser');
  }

  if (!sql) {
    try {
      console.log('Initializing PostgreSQL connection...');
      
      // Configure based on environment
      sql = postgres({
        user: SECRET_DB_USER,
        password: SECRET_DB_PASSWORD,
        host: SECRET_DB_HOST,
        port: parseInt(SECRET_DB_PORT || '5432'),
        database: SECRET_DB_NAME,
        // Optional parameters for better connection management
        max: 20, // Maximum number of clients in the pool
        idle_timeout: 30, // Maximum time in seconds that a client can remain idle in the pool
        connect_timeout: 2, // Timeout for connection in seconds
      });
      
      // Verify that the connection works
      await sql`SELECT 1`;
      
      console.log('PostgreSQL connection initialized successfully');
    } catch (error) {
      console.error('PostgreSQL connection initialization error:', error);
      throw error;
    }
  }
  
  return sql;
}

/**
 * Closes the PostgreSQL connection
 */
export async function closePostgresConnection(): Promise<void> {
  if (sql) {
    await sql.end();
    sql = null;
    console.log('PostgreSQL connection closed');
  }
}

/**
 * Gets guide data for a specific destination
 * @param destination The destination (e.g., "belgrade", "lake-como", etc.)
 * @returns The guide data in JSON format
 */
export async function getGuideData(destination: string): Promise<any> {
  if (!destination) {
    throw new Error('Destination parameter is required');
  }
  
  // Convert URL slug to destination name in DB
  // For example: "lake-como" → "lake como"
  const formattedDestination = destination.replace(/-/g, ' ').toLowerCase();
  
  try {
    const sql = await getPostgresConnection();
    
    // Query that extracts guide data
    const result = await sql`
      WITH location_data AS (
      SELECT 
          e.destination,
          l.cid,
          l.title,
          l.category,
          l.address,
          l.website,
          l.phone,
          l.review_count,
          l.review_rating,
          l.latitude,
          l.longitude,
          l.emails,
          l.created_at,
          l.current_step,
          -- Extract description from nested enhanced_json structure
          COALESCE(l.enhanced_json->'llm_analysis'->>'description', 'No description available') AS description,
          -- Create amenities array from boolean fields in llm_analysis (only where value is true)
          COALESCE(
          (SELECT jsonb_agg(key)
          FROM jsonb_each_text(l.enhanced_json->'llm_analysis')
          WHERE value = 'true' AND key != 'description'),
          '[]'::jsonb
          ) AS amenities
      FROM 
          pdf_agent.locations l
          JOIN pdf_agent.extractions e ON l.extraction_id = e.id
      WHERE 
          e.destination = ${destination}
          AND l.current_step >= 5     -- Only include locations that have completed step 5
      )

      SELECT 
      jsonb_build_object(
          'destination', (SELECT destination FROM location_data LIMIT 1),
          'extracted_at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS.US'),
          'location_count', (SELECT COUNT(*) FROM location_data),
          'locations', (  
          SELECT jsonb_agg(
              jsonb_build_object(
              'description', ld.description,
              'amenities', COALESCE(ld.amenities, '[]'::jsonb),
              'cid', ld.cid,
              'phone', ld.phone,
              'title', ld.title,
              'emails', ld.emails,
              'address', ld.address,
              'website', ld.website,
              'category', ld.category,
              'latitude', ld.latitude,
              'longitude', ld.longitude,
              'created_at', to_char(ld.created_at, 'YYYY-MM-DD"T"HH24:MI:SS.US'),
              'current_step', ld.current_step,
              'review_count', ld.review_count,
              'review_rating', ld.review_rating
              )
          )
          FROM location_data ld
          )
      ) AS result`;
    
    // Extract the result
    const data = result[0]?.result;
    
    if (!data) {
      throw new Error(`No guide data found for destination: ${destination}`);
    }

    return data;
  } catch (error) {
    console.error(`Error fetching guide data for destination ${destination}:`, error);
    throw error;
  }
}