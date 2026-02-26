# NimbusScope Weather SaaS App

Glassmorphism weather dashboard powered by Weatherstack:
- Current weather
- Forecast
- Historical weather
- Marine conditions
- Location search/autocomplete
- Rain notifications for active searched location

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` from `.env.example` and keep/update:
```env
WEATHERSTACK_API_KEY=your_key_here
PORT=3000
```

3. Run:
```bash
npm start
```

4. Open:
`http://localhost:3000`

## Notes

- The app uses a backend proxy (`server.js`) so API key stays server-side.
- Weatherstack feature availability (historical/forecast/marine) depends on your Weatherstack subscription plan.
