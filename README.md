# 🎮 NEON SNAKE // CYBER ARCADE

A highly visual, modern, retro-futuristic arcade Snake game built with HTML5 Canvas, Vanilla CSS, and JavaScript. Featuring liquid-smooth controls, glowing neon visuals, dynamic particle physics, custom sound effects synthesized in real-time, and multiple interactive cyber themes.

![Cyber Arcade Snake Banner](https://img.shields.io/badge/GRID__RUN-ONLINE-00f0ff?style=for-the-badge&logo=gamecontroller&logoColor=fff)
![Built with HTML5/CSS3/JS](https://img.shields.io/badge/Stack-Vanilla__JS_|_HTML5_|_CSS3-ff007f?style=for-the-badge)
![Powered by Vite](https://img.shields.io/badge/Dev__Server-Vite-bd00ff?style=for-the-badge&logo=vite)

---

## ✨ Features

- **Futuristic Visual Aesthetics**:
  - Full **canvas neon glow effects** (`shadowBlur`) on the snake, glowing data cores (foods), and wall barriers.
  - Tail scaling gradients that transition from head to tail.
  - **Dynamic Particle Emitter**: Generates glowing neon spark bursts upon eating foods and high-velocity debris explosions upon crash impacts.
  - **Screen Shake System**: Immersive tactile viewport shakes on collision impacts.
  - **Scrolling Background Grid**: Procedural parallax grid overlay that pulses in tempo.
- **Multiple Visual Skins**:
  - **Cyberpunk (Default)**: Hot Pink & Neon Cyan.
  - **Matrix**: Glowing Digital Rain Green.
  - **Amber Retro**: Classic Monochrome Terminal Amber.
  - **Vaporwave Dream**: Dreamy Violet & Aqua.
- **Enhanced Gameplay Logic**:
  - **Keystroke Input Queue**: Double-buffered directions preventing instant self-collision and input dropouts.
  - **Combo Multiplier Bar**: Speed-eating nodes boosts multipliers up to `4.0x`.
  - **Power-Up Prototypes**:
    - **Golden Kernel**: Adds `+5` points, locks the combo multiplier, and enters high-speed over-clock mode.
    - **Ghost Link**: Enables wall-phasing and tail pass-through abilities.
- **Real-Time Sound Synthesizer**:
  - Powered by the native **Web Audio API** (100% offline, zero audio asset files required).
  - Synthesizes chimes, arpeggios, white-noise explosions, and interactive two-tone walking bass thumps.
- **Universal Controls**:
  - Fully responsive scale-down wrapper.
  - Smart desktop keyboard arrow keys & W/A/S/D mapping.
  - Interactive **touch D-pad** and **canvas swiping** overlays for mobile devices.

---

## 🛠️ Installation & Local Setup

Get the game running on your computer locally in minutes.

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (version 18+ recommended).

### Steps
1. **Clone or Download the Project**:
   ```bash
   git clone https://github.com/your-username/neon-snake.git
   cd neon-snake
   ```

2. **Install Dependencies**:
   Installs Vite for hot-reloading development speed:
   ```bash
   npm install
   ```

3. **Start the Development Server**:
   Launch the game locally:
   ```bash
   npm run dev
   ```
   Open your browser and navigate to the local address displayed in the terminal (typically `http://localhost:5173/`).

4. **Build for Production** (Optional):
   Compile and bundle optimized static files:
   ```bash
   npm run build
   ```
   You can preview the built files using:
   ```bash
   npm run preview
   ```

---

## 🗺️ Project Development Roadmap

### Completed Milestones
- [x] **Visual Design System**: Established flexible theme CSS variables, responsive viewport grids, and glassmorphic panels.
- [x] **Core Game Loop**: Integrated fixed time-delta `requestAnimationFrame` ticker to run identically on 60Hz and high refresh-rate monitors.
- [x] **Fluid Canvas Rendering**: Developed glowing head-to-tail shrinking gradients, direction-facing eyes, and cell-aligned obstacles.
- [x] **Audio Synthesizer Engine**: Configured raw envelope nodes to play retro beeps, synth hums, and dynamic speed-synced walking bass beats.
- [x] **Power-Up Infrastructure**: Coded timers, multipliers, and active HUD bars.
- [x] **Mobile Responsive Support**: Implemented swipe gestures and virtual neon button D-pads.

### Future Goals
- [ ] **Global Leaderboard Integration**: Save and view world-wide high scores using a cloud database (Firebase/Supabase).
- [ ] **Custom Skins Shop**: Unlock cosmetics and custom tail decals with accumulated game points.
- [ ] **Multiplayer Grid Battles**: 1v1 local split-screen or online websocket snake grid matches.
- [ ] **Music Synth Upgrade**: Expand synth patterns into full looping ambient tracks.

---

## 👤 Author Contact

Created and maintained by:
- **Name**: Zain Habib
- **Email**: [zainhabib047@gmail.com](mailto:zainhabib047@gmail.com)
- **GitHub**: [Zain Habib Profile](https://github.com/zainhabib47)

Feel free to reach out with any feature suggestions, bugs, or code contributions!
