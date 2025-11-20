/**
 * Supabase Integration for Bicycle Recycling Form
 * 
 * SETUP INSTRUCTIONS:
 * 1. Create a Supabase project at https://supabase.com
 * 2. Create a table named "submissions" with columns:
 *    - id (UUID, primary key, auto-generated)
 *    - date_of_collection (text)
 *    - location (text)
 *    - brand (text)
 *    - type (text)
 *    - wheel_size (text)
 *    - rating (text)
 *    - parts_to_replace (text)
 *    - color (text, hex code)
 *    - color_name (text)
 *    - pictures (jsonb, array of base64 strings or URLs)
 *    - created_at (timestamp, auto-set)
 * 3. Set Row Level Security (RLS) to allow INSERT for public (or configure as needed)
 * 4. Copy your Supabase URL and ANON_KEY from project settings
 * 5. Update SUPABASE_URL and SUPABASE_ANON_KEY below
 * 6. Include this script in form.html: <script src="assets/supabase-integration.js" defer></script>
 */

// ===== CONFIGURATION =====
// Replace these with your Supabase credentials from https://app.supabase.com/project/[project-id]/settings/api
const SUPABASE_URL = ''; // e.g., 'https://yourproject.supabase.co'
const SUPABASE_ANON_KEY = ''; // your anon public key
const SUPABASE_TABLE = 'submissions'; // table name where data is stored

// ===== SUPABASE CLIENT SETUP =====
let supabase = null;

async function initSupabase() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Supabase integration: URL or ANON_KEY not configured. Skipping.');
    return false;
  }

  // Dynamically load Supabase client library if not already loaded
  if (typeof window.supabase === 'undefined') {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.async = true;
      script.onload = () => {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        resolve(true);
      };
      script.onerror = () => {
        console.error('Failed to load Supabase client library');
        resolve(false);
      };
      document.head.appendChild(script);
    });
  } else {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return true;
  }
}

// ===== FORM SUBMISSION HANDLER =====
document.addEventListener('DOMContentLoaded', async function() {
  const form = document.getElementById('regForm');
  if (!form) return;

  // Initialize Supabase
  const supabaseReady = await initSupabase();
  if (!supabaseReady) return;

  // Store the original form action
  const originalAction = form.action;

  // Listen to form submission
  form.addEventListener('submit', async function(e) {
    // Allow the form to submit normally, but also save to Supabase in parallel
    const formData = new FormData(this);
    const data = {};
    for (const [k, v] of formData.entries()) {
      if (k === 'pictures') continue; // handle separately
      if (data[k]) {
        // Handle multiple values (shouldn't happen in this form, but just in case)
        if (!Array.isArray(data[k])) data[k] = [data[k]];
        data[k].push(v);
      } else {
        data[k] = v;
      }
    }

    // Handle file uploads: convert to base64 data URLs
    const picturesInput = form.querySelector('input[name="pictures"]');
    if (picturesInput && picturesInput.files.length) {
      const pictures = [];
      for (let file of picturesInput.files) {
        try {
          const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          pictures.push(base64);
        } catch (err) {
          console.warn('Failed to read file', file.name, err);
        }
      }
      data.pictures = pictures;
    } else {
      data.pictures = [];
    }

    // Save to Supabase
    try {
      const { data: result, error } = await supabase
        .from(SUPABASE_TABLE)
        .insert([data]);

      if (error) {
        console.error('Supabase insert error:', error);
        alert('Failed to save submission to database: ' + error.message);
      } else {
        console.log('Submission saved to Supabase:', result);
        // Optionally show a success message
        const msg = document.createElement('div');
        msg.style.cssText = 'position:fixed;top:16px;left:16px;background:rgba(32,208,208,0.9);color:white;padding:12px 16px;border-radius:4px;z-index:9999;font-weight:600;';
        msg.textContent = '✓ Saved to Supabase!';
        document.body.appendChild(msg);
        setTimeout(() => msg.remove(), 3000);
      }
    } catch (err) {
      console.error('Unexpected error saving to Supabase:', err);
      // Don't block form submission; allow it to continue to original action
    }

    // Form will continue to submit normally to the original action (httpbin or wherever configured)
  });
});
