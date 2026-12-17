# Ad Assistant: Backend

Hackathon project (June 2024, team of three). An AI assistant for advertisers: it learns from a company's past ads and suggests budget, platforms, target audience and schedule for a new campaign, then generates ad copy and images.

Frontend: [hackathon-frontend](https://github.com/yreisoglu/hackathon-frontend)

## What it does

- Reads historical ads from MongoDB and aggregates results per tag (CTR, conversion rate, engagement, budget).
- Sends past ads as context to OpenAI (`gpt-4-turbo`, JSON mode) to predict campaign settings that maximise profit.
- Generates ad text and an image (`dall-e-3`), lets you regenerate a single part, and saves the final ad.

## API

| Method | Route | Description |
|---|---|---|
| `GET` | `/ads` | All stored ads |
| `GET` | `/tags` | Unique ad tags |
| `POST` | `/tag-output` | Aggregated metrics for a tag |
| `POST` | `/suggest` | Predict budget, platforms, audience, days for a description (with a comment per value) |
| `POST` | `/generate-ad` | Generate an ad with text and image |
| `POST` | `/regenerate-part` | Regenerate one part of a generated ad |
| `POST` | `/save-ad` | Persist an ad |

## Tech stack

Node.js, Express, Mongoose (MongoDB Atlas), OpenAI API.

## Getting started

```bash
npm install
```

Create `.env`:

```bash
MONGODB_URI=mongodb://localhost:27017/ads
OPENAI_API_KEY=sk-...
```

Then start the server:

```bash
node index.js     # http://localhost:3001
```

Sample data for seeding lives in [`mock-data/hotel-company-ads.js`](mock-data/hotel-company-ads.js).

## Notes

Hackathon code: no tests, one in-memory state per process. Treat it as a prototype.
