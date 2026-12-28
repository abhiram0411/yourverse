# YourVerse software and asset notices

The build uses the lockfile to emit installed runtime package names, source links, versions and available license texts in `dist/licenses.txt`. The application includes these additional notices.

| Component | Terms and use |
| --- | --- |
| React, React DOM, React Router, Motion, Radix UI, TanStack Query, Tailwind CSS and Zod | Open source. See the installed package notices for each release. |
| React Bits BlurText | David Haz, MIT with Commons Clause. Adapted for the landing headline. Preserve [the notice](public/design/react-bits-license.txt). This project does not resell the component. |
| GSAP | [Standard no-charge license](https://gsap.com/standard-license/). Used for the original theme transition. |
| Three.js and React Three Fiber | MIT. The [Fiber notice](public/design/fiber-license.txt) ships alongside the custom WebGL scene and its rendered fallback. |
| Inter Variable | Self-hosted under SIL Open Font License 1.1 via Fontsource. |
| Lucide | ISC and applicable MIT icon notices. |
| Tesseract.js and Tesseract.js Core | Apache 2.0. English language data from @tesseract.js-data/eng 1.0.0, 4.0.0_best_int, used only after the user requests OCR. The packaging declares MIT. See [English traineddata](https://github.com/tesseract-ocr/tessdata_fast) for the upstream Apache license. |
| Supabase JS | MIT. Hosted account, data and storage connections. |
| PGlite | Apache 2.0 and PostgreSQL license. Development and tests only. |
| Playwright, axe-core, Vite, Vitest, TypeScript, ESLint and Prettier | Development and test tooling. The lockfile includes their versions. No axe-core or browser binaries are distributed in the production bundle. |

The YourVerse mark, globe renderer, theme effect and photo background removal code were created for this project. The globe and its posters use simplified coastlines derived from the [Natural Earth 1:110m land dataset](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/), in the public domain. No character assets, third-party film clips, garment photos, product catalogs or paid models are bundled. Product details come from user-provided links or Schema.org JSON. Imported images must be local. Review the exact lockfile and applicable license terms again before public launch.

The landing page uses a locally hosted Latin subset of Fraunces Italic, copyright 2018 The Fraunces Project Authors. See the [SIL Open Font License 1.1](public/design/fraunces-ofl.txt).

## Food reference values

Food nutrition data from [TempoLife](https://tempolife.app), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [source CSV](https://github.com/tempolife-app/tempo-food-db/blob/main/data/tempolife-foods.csv) attributes the underlying data to USDA FoodData Central SR Legacy. The app selects common foods with the five required values, removes duplicate titles and presents kcal, protein, carbohydrates, fat and fibre per 100 g.

## Sign-in provider marks

The Google G is the [official sign-in branding asset](https://developers.google.com/identity/branding-guidelines). The GitHub mark comes from [GitHub Octicons](https://github.com/primer/octicons), [MIT license](public/design/octicons-license.txt). These marks identify the available authentication providers, not an affiliation or endorsement. They are locally served and do not add a provider SDK.
