# Ganindu Studio

An independent digital studio portfolio built with React, Vite, Framer Motion, Three.js, React Icons and EmailJS. The startup name and visual identity are a proposed direction, pending the owner's review; the website uses the existing portfolio's genuine project descriptions and screenshots.

## Development

```sh
npm ci
npm run dev
npm run build
node --test tests/*.test.mjs
```

The public site reads from the existing PortfolioContext, so project ordering, featured/status filters, galleries, skills and EmailJS configuration continue to use the owner's existing data and local admin tools. Project details are accessible via a native modal dialog. Projects without supplied media use a typographic treatment, not unrelated mockups.

## Design research and decisions

- [Studio Freight](https://www.landing.love/sites/studiofreight/) — confident type scale, minimal chrome, project-first presentation.
- [Locomotive](https://news.abstractfonts.com/fontsinuse/locomotive-portfolio-website-visual-identity) — combining editorial and utilitarian typography to create identity.
- [Premium agency design comparison](https://locomotive.ca/en/blog/top-web-design-agencies-premium-creative) — clarity about service scope and how work is presented.

The updated visual system uses a cinematic charcoal and acid-lime identity, custom metallic sculpture artwork (an original generated decorative image, not a client project), bold editorial typography, real project screenshots in presentation frames, and a high-contrast layout. Framer Motion drives the entrance choreography, scroll parallax, project reveal/filter transitions, gallery transitions and services accordion; the technology strip pauses on hover and the reduced-motion preference is respected. No reference site's identity or layouts have been copied. No fabricated clients, metrics, testimonials or team members have been introduced.

## Motion-led studio update

- Original procedural 3D metallic ribbon with continuous rotation, pointer response, adaptive resolution and offscreen pausing. Static artwork remains available for reduced-motion users and devices without WebGL.
- Interactive selected-project stage with directional transitions, project selector, complete filterable index, and existing case-study galleries.
- Native scroll-driven capability showcase with sticky active-service navigation, overlapping project visuals and animated crossfades; no scroll hijacking or video playback. Keyboard/click navigation and reduced-motion manual selection are supported.
- A company-focused studio introduction, approach and footer replace the public personal biography, résumé, certificates, personal social links and portrait favicon. The original admin data/files are retained; this is a public presentation change, not deletion of personal records from the repository.

## Verification

The public code has focused Node tests covering project filters, ordering, missing images and external links. Additional regression tests cover identical-write suppression and preservation of manual source HMR. The development autosave now initializes a baseline from the loaded data, writes only actual admin edits, skips identical data, and suppresses only the known internal write HMR event. Manual file edits still hot-reload normally. Run targeted lint with `npx eslint src/App.jsx src/utils/studio.js src/components/admin/AdminAuthModal.jsx`. Three.js is lazy-loaded for the animated hero; static artwork is retained for reduced-motion and unsupported WebGL environments. The existing project-wide lint errors in other admin/context/Vite files are outside this redesign.

## Important deployment notes

- EmailJS configuration is unchanged. Verify the actual production email delivery and approved domain before release.
- The inherited admin dashboard is a local editing tool, not a secure server-authenticated CMS. Its client-side PIN and Vite file-writing endpoints are not production access controls. Do not expose the Vite development server publicly. Migrate to server-side authentication and a protected CMS before using it for shared or sensitive production data.
- Startup messaging and brand name are proposed, not a registered company identity. Review the project credits and permissions for public screenshots, external links before launch.
