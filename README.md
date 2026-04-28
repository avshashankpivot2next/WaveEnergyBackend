# HubSpot Contact Upsert API (Express)

A simple Node.js + Express backend that creates a HubSpot contact, or updates an existing one to avoid duplicates.

## Setup

1) Install dependencies:

```bash
npm install
```

2) Create your `.env` file:

```bash
copy .env.example .env
```

Set:

```env
HUBSPOT_ACCESS_TOKEN=your_token_here
PORT=3000
```

3) Run the server:

```bash
npm run dev
```

## Endpoint

### POST `/create-contact`

Body (JSON):

```json
{
  "email": "jane.doe@example.com",
  "firstname": "Jane",
  "lastname": "Doe",
  "phone": "+15551234567"
}
```

Behavior:

- Searches HubSpot by `email`
- If found: updates that contact
- If not found: creates a new contact

Response (example):

```json
{
  "ok": true,
  "action": "updated",
  "contact": { "id": "123", "properties": { "email": "jane.doe@example.com" } }
}
```

## Notes

- Uses HubSpot CRM v3 endpoints:
  - Search: `POST /crm/v3/objects/contacts/search`
  - Create: `POST /crm/v3/objects/contacts`
  - Update: `PATCH /crm/v3/objects/contacts/{contactId}`

