# Daffa Ahmad Pangreksa | Data Science Portfolio

An interactive portfolio for a Data Science undergraduate and AI researcher at Universitas Negeri Surabaya, covering applied machine learning, Graph Neural Networks, and operational forecasting.

**Live site: [dapp-eng.github.io](https://dapp-eng.github.io/)**

---

## First Look

![Hero](assets/screenshot-hero.png)

The landing page is a 3D workbench built with Three.js. It shows a desk with a laptop, keyboard, and desk lamp, and it reacts to the visitor.

- **Daylight that follows the clock.** The scene uses your local time to light the desk: sunrise gold in the morning, a warm clear noon, deep orange at sunset, and a moonlit night. Colour and sun direction blend smoothly between hours instead of jumping between presets.
- **Time console.** Keys on the desk switch between morning, noon, sunset, and night manually, with a reset back to automatic.
- **Pull switch.** Pull the cord to flip between light mode and dark mode with the desk lamp on.
- **Orbit and explore.** Drag the scene to orbit the camera, hover the objects, and click them to jump to the matching section.
- **Hero details.** Rotating role titles, floating metric chips (GPA, benchmark scores, models), and a navigation bar to every section.

## Sections

| Section | What's inside |
|---|---|
| **About** | A physics-driven lanyard ID card you can drag and flip, a one-click ATS CV download, and a tear-off sticky note with quotes from famous people |
| **Skills** | Scrolling technology marquee, metric breakdown cards, and a skill radar matrix |
| **Projects** | KPI cards with expandable workflows and stacks, plus repositories loaded from GitHub |
| **Highlights** | An auto-touring gallery of competitions, honors, and lab collaborations |
| **Experience** | An alternating timeline with a shooting star that travels between milestones |
| **Awards** | Verified credentials and national competition results |
| **Research** | Publications and scientific writing |
| **Testimonials** | A sticky-note board with moderated submissions |
| **Contact** | Interactive pen scene and contact form |

Also included: a Data Science mini-games hub, a performance-aware "lite" mode for weaker devices, and responsive layouts for desktop and mobile.

## Tech Stack

- HTML, CSS, and vanilla JavaScript (ES modules), no build step
- Three.js for the workbench, effects, and contact scenes
- Firebase Realtime Database for testimonial moderation
- Formspree for the contact form
- GitHub Pages for hosting

## Project Structure

```
├── index.html
├── css/        # tokens, base, navbar-hero, sections, modals-games, responsive, upgrades
├── js/
│   ├── three/      # workbench, effects, and contact 3D scenes
│   ├── systems/    # time lighting, sun profile, lanyard physics, GitHub loader
│   ├── ui/         # renderers, i18n, admin, publisher, idQuote
│   ├── data/       # cvData.js (portfolio content)
│   ├── games/      # mini games
│   └── animations/ # text scramble, scroll motion
└── assets/     # images and logos
```

## Contact

- Portfolio: [dapp-eng.github.io](https://dapp-eng.github.io/)
- GitHub: [@dapp-eng](https://github.com/dapp-eng)
- LinkedIn: [daffaahmadpangreksa](https://www.linkedin.com/in/daffaahmadpangreksa)
- Instagram: [@dffaa.ap](https://www.instagram.com/dffaa.ap/)
- Email: daffaahmadpangreksa@gmail.com