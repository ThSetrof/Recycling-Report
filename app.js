/**
 * Main Application Script
 * Handles form submission, image resizing, color conversion, and data persistence
 */

const key = 'recycling:submissions';
const JSONBIN_URL = ''; // set your JSONBin endpoint here if desired
const JSONBIN_API_KEY = ''; // optional API key

// Initialize form handling when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('regForm');
  if (!form) return;

  function fileToDataURL(file) {
    return new Promise((res, rej) => {
      const reader = new FileReader();
      reader.onload = () => res(reader.result);
      reader.onerror = rej;
      reader.readAsDataURL(file);
    });
  }

  // Resize an image file using canvas and return a data URL (JPEG)
  async function resizeImageFile(file, maxDim = 1024, quality = 0.7) {
    if (!file.type.startsWith('image/')) return fileToDataURL(file);
    const dataUrl = await fileToDataURL(file);
    return await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        let { width: w, height: h } = img;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        if (scale < 1) { w = Math.round(w * scale); h = Math.round(h * scale); }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        try {
          const out = canvas.toDataURL('image/jpeg', quality);
          res(out);
        } catch (err) {
          res(dataUrl); // fallback to original data URL
        }
      };
      img.onerror = rej;
      img.src = dataUrl;
    });
  }

  // Show preview thumbnails when user selects files
  const picturesInput = document.getElementById('picturesInput');
  const preview = document.getElementById('preview');
  if (picturesInput) {
    picturesInput.addEventListener('change', async function() {
      preview.innerHTML = '';
      const files = Array.from(this.files || []);
      // limit immediate previews to first 10 to avoid UI overload
      for (let i = 0; i < Math.min(10, files.length); i++) {
        const f = files[i];
        try {
          const url = await fileToDataURL(f);
          const img = document.createElement('img');
          img.src = url;
          img.alt = f.name;
          img.className = 'preview-thumb';
          preview.appendChild(img);
        } catch (e) {
          console.warn('preview failed', e);
        }
      }
    });
  }

  // Handle form submission
  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    const fd = new FormData(this);
    const obj = {};
    
    // Collect form fields
    for (const [k, v] of fd.entries()) {
      if (k === 'pictures') continue; // handle separately
      obj[k] = v;
    }

    // Handle pictures: convert to data URLs
    const input = form.querySelector('input[name="pictures"]');
    const files = input && input.files ? Array.from(input.files) : [];
    if (files.length) {
      try {
        // resize images before converting to data URLs to reduce size
        const resized = await Promise.all(files.map(f => resizeImageFile(f, 1024, 0.7)));
        obj.pictures = resized; // array of data URLs (JPEG)
      } catch (err) {
        console.error('Failed to read/resize images', err);
        // fallback: try raw conversion
        try {
          const dataUrls = await Promise.all(files.map(f => fileToDataURL(f)));
          obj.pictures = dataUrls;
        } catch (e) {
          obj.pictures = [];
        }
      }
    } else {
      obj.pictures = [];
    }

    // Translate color hex to a human-friendly name (nearest from a small palette)
    function hexToRgb(hex) {
      hex = hex.replace('#', '');
      if (hex.length === 3) hex = hex.split('').map(h => h + h).join('');
      const n = parseInt(hex, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    function colorDistance(a, b) {
      return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
    }
    const palette = {
      'White': '#ffffff', 'Black': '#000000', 'Red': '#ff4d4d', 'Orange': '#ff9f48',
      'Yellow': '#ffd54f', 'Green': '#20d0d0', 'Teal': '#39d2c0', 'Blue': '#6fb3ff',
      'Purple': '#dda1ff', 'Pink': '#ff6f91', 'Brown': '#a5693b', 'Gray': '#9e9e9e'
    };
    if (obj.color) {
      const rgb = hexToRgb(obj.color);
      let best = { name: 'Custom', d: Infinity };
      for (const [name, hex] of Object.entries(palette)) {
        const pRgb = hexToRgb(hex);
        const d = colorDistance(rgb, pRgb);
        if (d < best.d) { best = { name, d }; }
      }
      obj.color_name = best.name;
    } else {
      obj.color_name = '';
    }

    // Save to localStorage
    const raw = localStorage.getItem(key);
    let arr = raw ? JSON.parse(raw) : [];
    arr.unshift(obj);
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (err) {
      alert('Unable to save submission (storage limit). Try fewer/smaller images.');
      console.error(err);
    }

    // If a JSONBin endpoint is configured, POST the submission there
    if (JSONBIN_URL) {
      try {
        const res = await fetch(JSONBIN_URL, {
          method: 'POST',
          headers: Object.assign(
            { 'Content-Type': 'application/json' },
            JSONBIN_API_KEY ? { 'X-Master-Key': JSONBIN_API_KEY } : {}
          ),
          body: JSON.stringify(obj)
        });
        if (!res.ok) { console.warn('JSONBin POST failed', res.status, await res.text()); }
      } catch (err) { console.error('Failed to POST to JSONBin', err); }
    }

    // POST to the form's action (by default https://httpbin.org/post) and open the response JSON in a new tab
    try {
      const actionRes = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(obj)
      });
      if (actionRes.ok) {
        const json = await actionRes.json();
        const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
      } else {
        console.warn('POST to form action failed', actionRes.status, await actionRes.text());
      }
    } catch (err) {
      console.error('Failed to POST to form action', err);
    }

    // Redirect back to index
    window.location.href = 'index.html';
  });
});
