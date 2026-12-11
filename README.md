# ARSENAL – Military Weapons Reference

A dark, neon-themed web app for browsing general public information about military weapons. Built with **React** and **Express.js**, it covers small arms, armor, aircraft, naval vessels, and missiles and air defense, with search, filters, and photos from Wikimedia Commons.

> **Note:** This is an informational reference project. It lists only general public specifications (type, origin, year introduced, role, crew, caliber, range). The sample records were written from general public knowledge, so verify figures against the sources below before relying on them.

## Features

- **Seven views:** Overview, Small arms, Armor, Aircraft, Naval, Missiles, and Sources
- **Overview dashboard:** Totals, latest introductions, and charts by category, decade, and country
- **Search and filters:** Global search, country-of-origin filter, and per-category text and status filters
- **Detail panel:** Click any weapon to see its specs, description, photo, and related systems
- **Photos with credit:** Images load from Wikipedia and Wikimedia Commons, with the photographer and license shown
- **Loading and error states:** Clear messages while data loads or if the API is offline
- **Accessible basics:** Keyboard navigation, focus handling, and `Esc` to close the detail panel

## Tech stack

| Part | Technology |
| --- | --- |
| Front end | React (Vite), plain CSS |
| Back end | Node.js, Express.js |
| Data | JSON file (`weapons.json`) |
| Images | Wikipedia and Wikimedia Commons APIs |

## Project structure

```
.
├── client/                  React app (Vite)
│   ├── src/
│   │   ├── App.jsx          Components and views
│   │   ├── arsenal.css      Theme and layout
│   │   └── main.jsx         Entry point
│   └── vite.config.js       Proxies /api to the Express server
└── server/                  Express API
    ├── server.js            Routes and image lookup
    ├── weapons.json         Weapon records
    └── package.json
```

Adjust the folder names above to match your repository.

## Getting started

**Requirements:** Node.js 18 or newer.

1. Clone the repository
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   ```

2. Start the API (terminal 1)
   ```bash
   cd server
   npm install
   npm start
   ```
   The API runs on `http://localhost:5000`.

3. Start the React app (terminal 2)
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Open the address Vite prints, usually `http://localhost:5173`.

4. Open `server/server.js` and replace the email in `USER_AGENT` with your own contact. Wikimedia asks every program that uses its API to identify itself.

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/weapons` | All weapons grouped by category |
| `GET /api/weapons/:category` | One category: `small`, `armor`, `air`, `naval`, `missile` |
| `GET /api/image/:id` | Photo URL, credit, and license for one weapon, for example `AC-01` |
| `GET /api/health` | Health check |

The weapons routes accept optional filters: `?country=Germany`, `?status=In service`, and `?q=tank`.

Each weapon record looks like this:

```json
{
  "id": "AR-01",
  "n": "M1 Abrams",
  "origin": "United States",
  "year": 1980,
  "role": "Main battle tank",
  "st": "In service",
  "spec": "4 crew · 120 mm smoothbore (M1A1 and later)",
  "desc": "Short description.",
  "wiki": "M1_Abrams"
}
```

## Adding or editing weapons

1. Edit `server/weapons.json`.
2. Set `wiki` to the exact Wikipedia article title (with underscores) so the photo lookup can find it.
3. Restart the server.

## Data sources and attribution

- **Wikidata** (CC0), **Wikipedia and Wikimedia Commons** (mostly CC BY-SA, credit required), **SIPRI databases** (free for non-commercial use with attribution), and US government fact sheets (generally public domain) are the recommended sources for specs.
- Photos come from Wikimedia Commons. Each photo's photographer and license are shown in the detail panel. Keep these credits visible if you reuse the images.

## Possible next steps

- Pull more weapons automatically from Wikidata
- Add a photo grid view and sorting by column
- Add a database (SQLite or MongoDB) instead of a JSON file
- Deploy the front end and API (for example Vercel and Render)

## License

Add a license for your code here (for example MIT). Data and images keep their own licenses, as described above.
