# ⚡ LifeOS — Command Center Start Page

# LifeOS

Every morning it's the same routine: open ten tabs just to check game news, see what movies are coming out, look at the weather and find the usual sites. I built LifeOS to fix that. It's a browser start page that brings everything together and feels more like a gaming launcher than a boring productivity app.

It's made for gamers and movie fans, especially in Sri Lanka, who are into PC and console gaming and Western movies and series. Open a new tab and everything you care about is right there.

## What it does

**Gaming.** Get the latest news from IGN, PC Gamer, Eurogamer, Rock Paper Shotgun and GameSpot, with filters for PC, PlayStation, Xbox, Nintendo and indie. See upcoming game releases with countdowns, free games from Epic and GamerPower, the best Steam deals (with rough prices in LKR), what's trending on Steam, and whether Steam, Epic, PSN, Xbox Live or Discord are having problems. There's also a backlog and wishlist to keep track of what you're playing, what you've finished and what you've given up on.

**Movies and series.** Everything comes from TMDB, filtered to English-language content only. Browse what's popular, what's in cinemas, upcoming movies with trailers, and new or returning series. A dedicated section shows what's available on streaming services in Sri Lanka, plus quick links to book at Scope Cinemas, PVR and Savoy. There's also a watchlist and a "releasing this week" strip so nothing slips past.

**Geek calendar.** Game releases, movie releases and series premieres all go into one timeline, and any of them can be added to your calendar with one click.

**Shortcuts and search.** A dock for your favourite sites that you can drag around, put into groups and open with Alt+1 to 9. It can even open the Steam, Discord or Spotify apps directly. The search bar has shortcuts too: type `yt`, `r`, `gh`, `steam`, `imdb` or `wiki` in front of a search to send it straight to that site. Ctrl+K opens a command palette for basically everything.

**Daily tools.** Weather (Colombo by default, or any city), currency rates to LKR, a world clock, tech news, notes, bookmarks, a to-do list, a Pomodoro timer, a gaming session timer that reminds you to take breaks, saved snippets for things like server IPs and gamertags, custom countdowns, and a habit tracker.

## Make it your own

The whole dashboard is a drag-and-drop grid, so you can move, resize and hide anything. It comes with four layouts (Gaming Mode, Movie Night, Work/Study and Minimal), and you can switch between them with a single key. There are dark and light themes, a few neon accent colours, custom backgrounds, and a Focus Mode that hides everything except the search bar and shortcuts.

LifeOS is fully usable from the keyboard, and every shortcut can be changed in the settings.

Your data stays in your browser. Nothing is stored on a server, and you can export or import everything as a JSON file whenever you want.

## How it's built

- React, TypeScript and Vite
- Tailwind CSS for the styling
- TanStack Query for fetching and caching data
- Zustand for saving settings and data locally
- Vercel serverless functions, so API keys never end up in the browser
- Installable as an app (PWA), and it can also be used as a new-tab page

Building this on my own was a fun challenge because it mixes everything I'm into. Along the way I learned a lot about working with different APIs, caching, keyboard handling and making a UI that people actually enjoy using every day.
