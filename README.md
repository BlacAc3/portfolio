# Portfolio v2 - High-Fidelity Design & Engineering

A modern, high-performance portfolio built with React 19, Vite, Tailwind CSS and Framer Motion. Dynamic content is powered by Sanity CMS, and communications are handled via EmailJS.

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <repository-url>
cd portfolio-v2
pnpm install
```

### 2. Environment Setup
Create a `.env` file in the root directory and populate it with your credentials:

```env
# Sanity Configuration
VITE_SANITY_PROJECT_ID=wov9veyj
VITE_SANITY_DATASET=production

# EmailJS Configuration
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key
```

### 3. Run Development Server
```bash
pnpm dev
```

---

## 🧠 Sanity Integration (CMS)

The project uses Sanity to manage projects, experience, skills, and site settings.

### Schema Structure
- **Site Settings**: Singleton document for global numbers (Experience years, Projects count) and the Hero tagline.
- **Projects**: Detailed project documents with image hotspots, technology tags, and categories.
- **Experience**: Professional timeline with "Current Role" toggles and responsibilities.
- **Toolkit (Skills)**: Categorized skills with proficiency levels (0-100).

### Implementation Details
- **Client Config**: Found in `src/lib/sanity.ts`.
- **Custom Hook**: `useSanity` hook in `src/hooks/useSanity.ts` handles fetching and loading states.
- **Image URL Builder**: Uses `@sanity/image-url` to serve optimized, cropped images.

---

## 📧 Email Service (EmailJS)

Contact form submissions are handled directly via the EmailJS Browser SDK.

### Setup Requirements
1. **Service**: Create an Email Service in your EmailJS dashboard (e.g., via Gmail).
2. **Template**: Create an Email Template. Use the following dynamic variables to match the form:
   - `{{from_name}}`: The sender's name.
   - `{{reply_to}}`: The sender's email address.
   - `{{subject}}`: The inquiry subject.
   - `{{message}}`: The message content.
3. **Public Key**: Found in the "Account" section of your EmailJS dashboard.

### Form Logic
The form uses `formRef` and `emailjs.sendForm` for robust, client-side delivery without a dedicated backend.

---

## 🎁 Holidays

On certain dates a greeting with a small line drawing appears under the introduction on the home page. `src/holidays/calendar.ts` decides which holiday it is from the visitor's own calendar day, and `registry.ts` holds each greeting and drawing.

Preview one on any day with `?holiday=<id>`: `new-years-eve`, `new-year`, `valentines`, `easter`, `eid`, `linux-birthday`, `independence`, `halloween`, `christmas`, `boxing-day`.

---

## 🏁 Pit Lane Atelier (concept)

A separate site concept at `/atelier/`. Its code is in `src/atelier/` and its page is `atelier/index.html`; the main site is not affected.

- **Dark and light:** pit lane is the dark mode, the garden is the light mode. They share all content (`content.ts`) but not their layout: `layouts/pit.tsx` and `layouts/garden.tsx`. The page follows the visitor's device until they use the switch in the nav, which is then remembered. Link straight to one with `/atelier/?style=pitlane` or `/atelier/?style=garden`.
- **One light per mode:** `studio` (still) and `garden` (sun through moving leaves). Panels use `gl/shaders.ts` and `gl/garden.ts`; objects use `three/stage.ts`. Both read the same leaf shadows from `gl/breeze.ts`, so they move together. The breeze stops with reduced motion and in hidden tabs, and slows down on devices that cannot keep up.
- **Time trial:** the hero car drives itself until someone holds the circuit, Space, W or Up; let go to brake, Q or Escape for autopilot. The driving is in `src/atelier/race.ts`. After changing it or the circuit, run `node design/racing-line.mjs` to find the fastest line again; the best lap is kept in the visitor's browser.
- **Materials** are drawn in the browser by the files in `src/atelier/gl/`; there are no texture images. Without WebGL, plates fall back to plain colour.
- **Objects** (dark: steering wheel, gear gate, start button, tyres, rev counter; light: sliding screen, chest of drawers, bamboo tipper, locking joint, wind bell) are 3D models that can be handled. `src/atelier/three/` holds one file per object plus the shared renderer (`stage.ts`), finishes (`surfaces.ts` for dark, `matter.ts` for light) and the one sound, the start button's engine (`sound.ts`, `v12.ts`). They load as their section comes near; a still picture stands in until then, and stays if there is no WebGL.
- **Changing mode** (`src/atelier/sweep.ts`): a brush sweeps light mode in and a racing car brings dark mode back. Their pictures in `public/wipe/` are made by `design/wipe.py` from `design/models/brush.py` and `f1.py`.
- **Rebuilding a model:** the models are Python scripts in `design/models/`. With Python 3.13, `pip install bpy==5.3.1 shapely pillow`, then `python design/models/build.py gate out/` and `node design/models/squeeze.mjs out/gate-raw.glb public/models/atelier/gate.glb` (needs `@gltf-transform/core`, `/extensions`, `/functions` and `meshoptimizer`, which are not site dependencies). Copy the `.webp` files from `out/` beside it. Add `DRAFT=1` in front for a quick, rough build. The still picture (`gate.webp`) is a capture of the finished object from the page. Part and material names are what the page looks for, so keep them.
- **Sample content:** the lap times are made up, and the page says so. The circuit is invented.
- **Research and design notes** are in `design/`.

## 🌐 Deployment (Vercel)

The project is optimized for Vercel.

### SPA Routing
To allow page refreshes on deep routes (e.g., `/work`) without 404 errors, a `vercel.json` file is included:

```json
{
  "rewrites": [
    {
      "source": "/atelier/:path*",
      "destination": "/atelier/index.html"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

---

## 🛠 Technologies Used
- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS (v4), Vanilla CSS
- **Animation**: Framer Motion
- **CMS**: Sanity.io
- **Email**: EmailJS
- **Icons**: React Icons (Hi2, Fa, Md)

## 📄 License
MIT
