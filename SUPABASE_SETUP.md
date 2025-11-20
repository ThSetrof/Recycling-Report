# Supabase Integration Setup

This project includes optional Supabase integration to persist form submissions to a cloud database.

## Quick Start

### 1. Create a Supabase Project
- Go to [supabase.com](https://supabase.com) and create a free account
- Create a new project
- Copy your **Project URL** and **anon public key** from Settings → API

### 2. Create the Submissions Table
In the Supabase dashboard, go to SQL Editor and run:

```sql
CREATE TABLE submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date_of_collection TEXT,
  location TEXT,
  brand TEXT,
  type TEXT,
  wheel_size TEXT,
  rating TEXT,
  parts_to_replace TEXT,
  color TEXT,
  color_name TEXT,
  pictures JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMP DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (adjust policy as needed for production)
CREATE POLICY "Allow public insert" ON submissions 
  FOR INSERT WITH CHECK (true);
```

### 3. Configure the Integration
Edit `assets/supabase-integration.js` and fill in your credentials at the top:

```javascript
const SUPABASE_URL = 'https://yourproject.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-public-key-here';
```

### 4. Enable the Script in form.html
Add this line to `form.html` in the `<head>`:

```html
<script src="assets/supabase-integration.js" defer></script>
```

### 5. Test
Serve the project locally and submit a form:

```bash
python3 -m http.server 8000
# open http://localhost:8000/form.html
# fill and submit the form
# check Supabase dashboard → submissions table to see the data
```

## How It Works

- The `supabase-integration.js` script intercepts form submission
- Converts files to base64 data URLs
- Saves the data to your Supabase `submissions` table
- Displays a success message on the page
- Allows the form to continue submitting to httpbin (or your original action) for redundancy

## Security Notes

- **Do NOT commit your ANON_KEY to public repos** — configure it locally or via environment variables in production
- The `ANON_KEY` is meant for client-side use with appropriate Row Level Security policies
- For production, configure RLS to restrict who can insert/read/update/delete submissions
- Consider disabling direct form submission to httpbin if only using Supabase

## Optional: Remove httpbin Submission

If you want submissions to go only to Supabase (not httpbin), change the form action in `form.html`:

```html
<!-- Before -->
<form id="regForm" class="panel" action="https://httpbin.org/post" method="post" enctype="multipart/form-data">

<!-- After (just a placeholder action) -->
<form id="regForm" class="panel" action="#" method="post" enctype="multipart/form-data">
```

Then the form will only submit data to Supabase (and preventDefault can be added if desired).

## Troubleshooting

- **"Supabase integration: URL or ANON_KEY not configured"** → Fill in credentials in `supabase-integration.js`
- **RLS policy errors** → Check your Supabase RLS policies allow INSERT
- **Large file uploads** → Supabase has limits on row size; consider storing files separately (e.g., Supabase Storage)
- **CORS errors** → Supabase should handle this, but verify your project settings

## Advanced: Use Supabase Storage for Pictures

For better performance with large images, store pictures in Supabase Storage instead of inline base64:

1. Enable Supabase Storage in your project
2. Create a public bucket named `pictures`
3. Modify `supabase-integration.js` to upload files to storage and save URLs instead of base64

Example:
```javascript
const { data: uploadData, error: uploadError } = await supabase.storage
  .from('pictures')
  .upload(`submissions/${id}/${file.name}`, file);
```

Enjoy!
