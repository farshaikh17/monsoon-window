import { CompartmentState } from '../types';
import { calculateWindowSashOffset } from './renderer-math';

export function createCompartmentSvg(): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1200 800');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('id', 'compartment-svg');
  svg.classList.add('compartment-scene');

  svg.innerHTML = `
    <defs>
      <!-- Tungsten Warm Lamp Glow Gradient -->
      <radialGradient id="lampGlowGradient" cx="20%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#ffb347" stop-opacity="0.92" />
        <stop offset="35%" stop-color="#ff9933" stop-opacity="0.5" />
        <stop offset="70%" stop-color="#e65c00" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#1a0f00" stop-opacity="0" />
      </radialGradient>

      <!-- Glass Reflection Highlight -->
      <linearGradient id="glassReflection" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />
        <stop offset="30%" stop-color="#ffffff" stop-opacity="0.08" />
        <stop offset="31%" stop-color="#000000" stop-opacity="0.0" />
        <stop offset="70%" stop-color="#ffffff" stop-opacity="0.05" />
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.15" />
      </linearGradient>

      <!-- Teak Wood Grain Gradient -->
      <linearGradient id="teakGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#4a2511" />
        <stop offset="50%" stop-color="#3d1e0d" />
        <stop offset="100%" stop-color="#2a1409" />
      </linearGradient>

      <!-- Brass Metallic Gradient -->
      <linearGradient id="brassGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d4af37" />
        <stop offset="40%" stop-color="#ffd700" />
        <stop offset="70%" stop-color="#aa8012" />
        <stop offset="100%" stop-color="#735508" />
      </linearGradient>

      <!-- Leatherette Berth Gradient -->
      <linearGradient id="berthGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#1e4d58" />
        <stop offset="40%" stop-color="#14373f" />
        <stop offset="100%" stop-color="#0b1f24" />
      </linearGradient>

      <!-- Mask for Window Viewport Cutout -->
      <mask id="windowViewportMask">
        <rect width="1200" height="800" fill="white" />
        <!-- The window opening: black cuts out the compartment wall so canvas shows through -->
        <rect x="280" y="70" width="640" height="510" rx="18" fill="black" />
      </mask>
    </defs>

    <!-- COMPARTMENT INTERIOR WALL (with cutout mask for window opening) -->
    <rect width="1200" height="800" fill="#2d3748" mask="url(#windowViewportMask)" id="interior-wall" />
    
    <!-- WALL SHADOW AND VIGNETTE -->
    <rect width="1200" height="800" fill="#000000" opacity="0.3" mask="url(#windowViewportMask)" />

    <!-- UPPER LUGGAGE RACK BEAMS -->
    <g id="upper-berth-rack">
      <rect x="0" y="0" width="1200" height="28" fill="#1a202c" />
      <rect x="0" y="24" width="1200" height="5" fill="url(#brassGradient)" />
      <!-- Support brackets -->
      <path d="M 80 0 L 80 40 L 120 0 Z" fill="#2d3748" />
      <path d="M 1120 0 L 1120 40 L 1080 0 Z" fill="#2d3748" />
    </g>

    <!-- WINDOW SURROUND & ARCHITRAVE -->
    <g id="window-architrave">
      <!-- Outer Frame -->
      <rect x="264" y="54" width="672" height="542" rx="24" fill="none" stroke="url(#teakGradient)" stroke-width="20" />
      <rect x="272" y="62" width="656" height="526" rx="20" fill="none" stroke="#171923" stroke-width="4" />

      <!-- Brass Corners & Latches -->
      <rect x="264" y="54" width="28" height="28" rx="6" fill="url(#brassGradient)" />
      <rect x="908" y="54" width="28" height="28" rx="6" fill="url(#brassGradient)" />
      <rect x="264" y="568" width="28" height="28" rx="6" fill="url(#brassGradient)" />
      <rect x="908" y="568" width="28" height="28" rx="6" fill="url(#brassGradient)" />
    </g>

    <!-- SLIDING WINDOW SASH (INTERACTIVE OBJECT 1: WINDOW) -->
    <g id="window-sash" class="interactive-sash" style="transform: translateY(0px); transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);">
      <!-- Window Sash Glass Frame -->
      <rect x="280" y="70" width="640" height="510" rx="16" fill="url(#glassReflection)" />
      <!-- Subtle tint and glass reflections -->
      <path d="M 320 70 L 600 70 L 420 580 L 280 580 Z" fill="#ffffff" opacity="0.04" />
      
      <!-- Lower Sash Heavy Teak Grip -->
      <rect x="280" y="540" width="640" height="40" rx="6" fill="url(#teakGradient)" stroke="#1a0f00" stroke-width="2" />
      
      <!-- Brass Central Sash Lift Handles -->
      <rect x="520" y="548" width="160" height="24" rx="12" fill="url(#brassGradient)" stroke="#5c440a" stroke-width="1.5" />
      <circle cx="550" cy="560" r="4" fill="#2d1c03" />
      <circle cx="650" cy="560" r="4" fill="#2d1c03" />
      
      <!-- Left/Right Window Latches -->
      <rect x="290" y="546" width="24" height="28" rx="4" fill="url(#brassGradient)" />
      <rect x="886" y="546" width="24" height="28" rx="4" fill="url(#brassGradient)" />
    </g>

    <!-- ICONIC INDIAN RAILWAY SAFETY BARS (Stationary front bars) -->
    <g id="window-safety-bars" opacity="0.95">
      <!-- Horizontal round steel bars across the lower third of the window -->
      <rect x="276" y="410" width="648" height="10" rx="5" fill="#4a5568" stroke="#1a202c" stroke-width="1.5" />
      <rect x="278" y="412" width="644" height="2" fill="#718096" />
      
      <rect x="276" y="465" width="648" height="10" rx="5" fill="#4a5568" stroke="#1a202c" stroke-width="1.5" />
      <rect x="278" y="467" width="644" height="2" fill="#718096" />

      <rect x="276" y="520" width="648" height="10" rx="5" fill="#4a5568" stroke="#1a202c" stroke-width="1.5" />
      <rect x="278" y="522" width="644" height="2" fill="#718096" />
    </g>

    <!-- WINDOW SILL LEDGE -->
    <g id="window-sill">
      <rect x="250" y="580" width="700" height="24" rx="4" fill="url(#teakGradient)" stroke="#1a0f00" stroke-width="2" />
      <rect x="252" y="580" width="696" height="3" fill="#8c582f" />
    </g>

    <!-- STEAMING CLAY CHAI CUP (Kullad on the window sill) -->
    <g id="chai-kullad" transform="translate(860, 520)">
      <!-- Earthen cup body -->
      <path d="M 12 60 L 22 25 L 48 25 L 58 60 Z" fill="#b36239" stroke="#783416" stroke-width="2" />
      <ellipse cx="35" cy="25" rx="13" ry="4" fill="#542410" />
      <!-- Rich milk tea surface -->
      <ellipse cx="35" cy="26" rx="11" ry="3" fill="#c68a4c" />
      <!-- Subtle rising steam strokes -->
      <path class="chai-steam" d="M 33 20 Q 30 10 35 0" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.4" />
      <path class="chai-steam" d="M 38 18 Q 42 8 37 -2" stroke="#ffffff" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.3" />
    </g>

    <!-- READING BERTH LAMP (INTERACTIVE OBJECT 2: LAMP) -->
    <g id="reading-lamp" class="interactive-lamp" transform="translate(100, 160)">
      <!-- Wall Mount Bracket -->
      <rect x="0" y="30" width="22" height="60" rx="6" fill="url(#brassGradient)" stroke="#5c440a" stroke-width="2" />
      <circle cx="11" cy="42" r="4" fill="#2d1c03" />
      <circle cx="11" cy="78" r="4" fill="#2d1c03" />

      <!-- Curved Brass Swivel Arm -->
      <path d="M 22 55 C 55 55, 65 30, 85 30" fill="none" stroke="url(#brassGradient)" stroke-width="8" stroke-linecap="round" />
      
      <!-- Bell Lamp Shade -->
      <path d="M 75 25 L 125 5 L 135 65 L 85 45 Z" fill="url(#brassGradient)" stroke="#5c440a" stroke-width="2" />
      
      <!-- Bulb & Inner Reflector Glow -->
      <ellipse cx="128" cy="35" rx="7" ry="24" fill="#ffefa0" id="lamp-bulb" opacity="0.3" />

      <!-- PULL CORD CHAIN & BEAD HANDLE -->
      <g id="lamp-cord-group" class="interactive-cord" cursor="pointer">
        <!-- Cord line -->
        <line id="lamp-cord-line" x1="110" y1="55" x2="110" y2="170" stroke="url(#brassGradient)" stroke-width="2.5" stroke-dasharray="3,2" />
        <!-- Teardrop Brass Pull Bead -->
        <path id="lamp-cord-handle" d="M 106 170 C 104 185, 116 185, 114 170 Z" fill="url(#brassGradient)" stroke="#4a3504" stroke-width="1.5" />
      </g>
    </g>

    <!-- TUNGSTEN WARM RADIAL ILLUMINATION LAYER (Glows when lamp is ON) -->
    <rect id="lamp-illumination-layer" width="1200" height="800" fill="url(#lampGlowGradient)" opacity="0" pointer-events="none" style="transition: opacity 0.5s ease-in-out;" />

    <!-- LOWER BERTH CUSHION (Comfortable Indian Railway Sleeper Berth) -->
    <g id="lower-berth">
      <!-- Main Cushion Body -->
      <rect x="0" y="604" width="1200" height="196" fill="url(#berthGradient)" />
      <!-- Top Beading / Piping -->
      <rect x="0" y="604" width="1200" height="8" fill="#296370" />
      
      <!-- Vertical Quilted Stitch Details -->
      <g stroke="#0f262c" stroke-width="2.5" opacity="0.65">
        <line x1="150" y1="612" x2="150" y2="800" />
        <line x1="300" y1="612" x2="300" y2="800" />
        <line x1="450" y1="612" x2="450" y2="800" />
        <line x1="600" y1="612" x2="600" y2="800" />
        <line x1="750" y1="612" x2="750" y2="800" />
        <line x1="900" y1="612" x2="900" y2="800" />
        <line x1="1050" y1="612" x2="1050" y2="800" />
      </g>

      <!-- Vintage Brass Berth Number Tag -->
      <rect x="80" y="626" width="56" height="32" rx="4" fill="url(#brassGradient)" stroke="#4a3504" stroke-width="1.5" />
      <text x="108" y="648" font-family="'Courier New', monospace" font-size="16" font-weight="bold" fill="#241802" text-anchor="middle">37</text>
      <text x="108" y="668" font-family="sans-serif" font-size="8" font-weight="bold" fill="#4a3504" text-anchor="middle">LOWER</text>
    </g>
  `;

  return svg;
}

export function updateCompartmentSvg(svg: SVGElement, state: CompartmentState) {
  // Update sliding window sash position
  const sash = svg.querySelector('#window-sash') as SVGGraphicsElement | null;
  if (sash) {
    const offset = calculateWindowSashOffset(state.window, 510);
    sash.style.transform = `translateY(${offset}px)`;
  }

  // Update lamp illumination
  const illumination = svg.querySelector('#lamp-illumination-layer') as SVGRectElement | null;
  const bulb = svg.querySelector('#lamp-bulb') as SVGEllipseElement | null;
  if (illumination) {
    illumination.style.opacity = state.lamp === 'on' ? '0.85' : '0';
  }
  if (bulb) {
    bulb.style.opacity = state.lamp === 'on' ? '0.95' : '0.25';
  }

  // Atmospheric shift from dusk into deep rainy night when lamp is on
  const wall = svg.querySelector('#interior-wall') as SVGRectElement | null;
  if (wall) {
    wall.setAttribute('fill', state.lamp === 'on' ? '#18202c' : '#2d3748');
  }
}
