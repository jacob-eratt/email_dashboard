# Meeting dashboard

A local demo of scheduling a meeting by clicking, typing, or both. It opens with a meeting already filled in from an email thread; you adjust it and send. All people and calendars are made up, and no email is sent.

## Run

```
npm install
npm start
```

Open http://localhost:3000. Requires Node 20 or later.

The assistant uses this computer's Claude Code sign-in. It is for the signed-in person only, so the server accepts requests from this computer alone. If anyone else will use the demo, set `ANTHROPIC_API_KEY`, which is used instead. `AGENT_MODEL` changes the model.

## How it works

- `data/db.json` is the database: people, calendars, the incoming meeting request and starting preferences.
- `public/index.html` is the dashboard. Every change goes through one list of actions (`OPS`), whether it came from a click or the assistant.
- `lib/agent.js` sends typed requests to the model, which answers with actions from that list. `lib/validate.js` drops anything invalid.
- Finding and ranking times is ordinary code. The model never decides who is free.

"Always" preferences are saved to `data/saved-preferences.json`. To clear them, open http://localhost:3000/?demo and use "Start over".

## Check

- `npm test` checks the validation.
- `npm run check:agent` sends 18 real requests to the model.
