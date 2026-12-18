# LA Photo Club

A mobile-first three-day photography scavenger hunt and photo-book builder.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Deploy to Vercel
Push this folder to GitHub, import the repository in Vercel, and use:
- Build command: `npm run build`
- Output directory: `dist`

## How the photo workflow works
1. Take photos on a separate digital camera.
2. Transfer them to the phone using the camera's Wi-Fi transfer feature, cable, or an SD-card reader.
3. Open LA Photo Club on that phone and use **Upload camera-roll photos**.
4. Import multiple photos, then assign each to a challenge. Or upload directly from an individual challenge.
5. Open the Photo Book and use **Print / Save PDF** to export a print-ready PDF from the browser.

## Important storage note
This first deployable version stores photos in IndexedDB on the device/browser where they are imported. It does not upload them to cloud storage or sync them between devices. The online book can be viewed in the same browser/device. Before treating the project as a shareable cloud photo book, configure a storage/database provider (for example Supabase) and add authentication or a private access code. Do not put private service-role keys in frontend code.
