# Minglink

Free, serverless QR-code networking cards for meetups and community events.

At most meetups, networking is random: you talk to whoever is standing next to you and hope it's useful. With Minglink, everyone makes a 30-second card listing **what they can help with** and **what they're looking for**. Scan someone's QR code with your phone camera and you instantly see how well you match, and in which direction.

## How it works

- **No server, no sign-up, no database.** Your card is saved only in your browser (`localStorage`) and inside your QR code.
- The card is encoded in the URL fragment (`#p=...`), which browsers never send to a server.
- When you scan someone's card, Minglink compares their "can help with" against your "looking for" (and the other way round) and shows a match score, with the overlapping tags highlighted.
- Contact links are limited to `https://`, email, and phone numbers, so a card can't carry a malicious link.

> Privacy note: anything you put on your card can be read by anyone who scans your QR code.

## Run it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

QR links point to the address the page is served from, so for use at a real event, host it (GitHub Pages works).

## Tests

The matching logic lives in `match.js` (pure functions, no DOM) and is tested with Node's built-in test runner:

```bash
npm test   # Node 18+
```

## Project structure

| File | What it does |
| --- | --- |
| `index.html` | The page and its styles (Hebrew, right-to-left) |
| `app.js` | UI: create a card, show the QR code, show the match |
| `match.js` | Tag parsing, matching, scoring, encoding and decoding |
| `test/match.test.js` | Tests for `match.js` |

## Status

Early stage (v0.1). I'm validating the idea with meetup and community organizers.

## Roadmap

- Organizer mode: one event QR code and a list of attendees who opted in
- Smarter matching (synonyms, Hebrew and English together)
- Bundle the QR library instead of loading it from a CDN
- English interface

## Contributing

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
