# DailyVC


DailyVC is a daily game with questions on billion-dollar valuations, corporate frauds and forgotten startups. Its for people interested in entrepreneurship, startups, and Silicon Valley culture. There are 7 daily questions. 

## Description

The app is built using SvelteKit and TypeScript and can be deployed to Cloudflare Workers.

## Screenshots

### Daily quiz

<img width="672" height="565" alt="DailyVC daily quiz" src="https://github.com/user-attachments/assets/0efda1cc-b19d-4a18-a594-ad7fda1ee59c" />

### Quiz question example

<img width="675" height="349" alt="DailyVC quiz questions" src="https://github.com/user-attachments/assets/39171bea-45b2-4dad-87b4-0d4f65205ea0" />

### Mobile quiz view

<img width="693" height="926" alt="DailyVC mobile quiz view" src="https://github.com/user-attachments/assets/a62bcd6f-4f1a-457a-8014-d8d07b7cb33f" />

## Getting Started

### Dependencies

- Node.js 20 or newer
- npm
- A current SvelteKit-compatible browser
- Deployment software (optional)

The project uses Svelte, SvelteKit, TypeScript, Vite, and Wrangler.

### Installing

1. Clone the repository:

   ```bash
   git clone https://github.com/kittenmitosis/dailyvc.git
   cd dailyvc
   ```

2. Install the dependencies:

   ```bash
   npm install
   ```

### Executing

Start the local development server:

```bash
npm run dev
```

Open the local URL printed by Vite,

Run type and Svelte checks:

```bash
npm run check
```

Build the production version:

```bash
npm run build
```

Preview the hosting build locally:

```bash
npm run preview
```

Deploy to host (e.g Cloudflare):

```bash
npm run deploy
```

## Help

If the server doesn't start, make sure that Node.js and npm are installed and remove stale dependencies:

```bash
rm -rf node_modules package-lock.json
npm install
npm run dev
```

Then:

```bash
npm run check
npm run dev
```

## License

MIT License

Copyright (c) 2026 Attribution Protocol Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.