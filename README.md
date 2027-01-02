# Social Post Planner

A month-view content calendar for small businesses and creators. Plan posts for Instagram, TikTok, LinkedIn, X, Threads, YouTube Shorts, Facebook and WhatsApp, check caption length, and export to a spreadsheet or your calendar app. Everything stays in your browser.

**Live demo:** https://itsmefaijas.github.io/social-post-planner/

## Features

- Month calendar (week starts Sunday, Monday or Saturday)
- Each post: date, time, platform, status (Idea, Draft, Scheduled, Posted), title, caption
- Live caption counter per platform limit, emoji counted as one character, hashtag count with Instagram's 30-tag limit
- Download the month as CSV, or as an `.ics` file that adds each post as a reminder in Google Calendar, Outlook or Apple Calendar
- Import posts from CSV (`date, time, platform, status, title, caption`)
- **Hashtag sets**: save groups of hashtags and add them to a caption with no repeats
- **Repeat a post** every few days and **post on more platforms** in one save
- **Filter** the calendar by platform or status, and set a **weekly goal** to see which weeks are short
- Copy caption button
- Works offline; data saved in `localStorage`

## Run locally

Open `index.html`. Tests: `node --test` (Node 18+).

## Note

Platform caption limits change from time to time; they are listed in `planner.js` (`LIMITS`). This tool does not post for you.

## License

MIT © Faijas · AutoTechServe
