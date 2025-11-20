/**
 * Color Converter
 * Converts hex color codes to human-friendly color names using a small palette.
 */

function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map(h => h + h).join('');
  }
  const n = parseInt(hex, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255
  };
}

function colorDistance(a, b) {
  return Math.sqrt(
    (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2
  );
}

const colorPalette = {
  'White': '#ffffff',
  'Black': '#000000',
  'Red': '#ff4d4d',
  'Orange': '#ff9f48',
  'Yellow': '#ffd54f',
  'Green': '#20d0d0',
  'Teal': '#39d2c0',
  'Blue': '#6fb3ff',
  'Purple': '#dda1ff',
  'Pink': '#ff6f91',
  'Brown': '#a5693b',
  'Gray': '#9e9e9e'
};

function hexToColorName(hex) {
  if (!hex) return 'Custom';
  const rgb = hexToRgb(hex);
  let best = { name: 'Custom', d: Infinity };
  for (const [name, colorHex] of Object.entries(colorPalette)) {
    const pRgb = hexToRgb(colorHex);
    const d = colorDistance(rgb, pRgb);
    if (d < best.d) {
      best = { name, d };
    }
  }
  return best.name;
}

// Attach to form submission if the form exists
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('regForm');
  if (!form) return;

  form.addEventListener('submit', function(e) {
    const colorInput = form.querySelector('input[name="color"]');
    if (colorInput && colorInput.value) {
      const colorName = hexToColorName(colorInput.value);
      
      // Remove any existing color_name field
      const existing = form.querySelector('input[name="color_name"]');
      if (existing) existing.remove();
      
      // Add a hidden field with the color name
      const hiddenField = document.createElement('input');
      hiddenField.type = 'hidden';
      hiddenField.name = 'color_name';
      hiddenField.value = colorName;
      form.appendChild(hiddenField);
    }
  });
});
