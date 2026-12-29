# Chat opener

Paste everything below the line into a new chat to carry on with this project.
Kept up to date by Claude; last updated 29 Dec 2026.

---

This is my SAMPLE TO PO FMS project: a web app for Shree Ram Fashion (brands Lillybell and
TTICK-LETTS) that follows a sample from creation to approval, wishlist, design number, CAD
drawing, accessory lists, material lists, purchase orders and receiving. It is LIVE since
16 Dec 2026 and people use it every day, so be careful with the live data.

WHERE THINGS ARE
- Project folder on my computer: C:\Users\User\Desktop\NG WEBAPPS\SAMPLE TO PO FMS
- Read docs/PROJECT_BIBLE.md first (single source of truth), then docs/PROGRESS.md,
  docs/DECISIONS.md and docs/FUTURE.md. CLAUDE.md has the working rules.
- Database: Supabase project "SAMPLE TO PO FMS" (Mumbai), in the organisation NG Production.
  It is a paid plan and not my own account: never create anything there that costs money
  without my plain yes.
- Code: GitHub NG-MIS/sample-to-po-fms, hosted on Vercel.
- Google Sheet copy of the data (one way, app to sheet): FMS_TO_PO_BACKEND_COPY. My own tab
  "Sample Export" in it is driven by formulas.
- My earlier app, for reference only (read-only): ...\NG WEBAPPS\NG SAMPLE FMS NEW\NG SAMPLE FMS NEW

HOW WE WORK
- Confirm your understanding in plain language before building anything larger.
- Ask me questions ONE AT A TIME.
- Plain language in replies: no table names or jargon.
- You build, check, and commit on my computer. I do git push, Vercel and Supabase dashboard
  steps myself. After I push I must reload the app (Ctrl + Shift + R) to see the change.
- Update the docs with every change.
- Every database change also updates the Google Sheet copy in the same change; tell me when
  I must re-copy the script.
- Run the checks before saying something is done, and tell me plainly what could not be checked.
- Before removing anything from the live data, show me exactly what will go and wait for my yes.
- When the database asks me to approve something, tell me first so I am at the screen.

STANDING RULES FOR EVERY SCREEN
Reusable components; search, sort, filter and column selector everywhere; every image
clickable; Esc closes; group by two levels; export; masters have import with a template;
accordion-style bars lined up like a table; phone view; instructions behind an (i) button;
dates as D-M-YY; tooltips for counts and signs; soft emerald theme; Edit is a gear sign;
Take photo beside every picture button on a phone. Google Sheet tabs: Merriweather 10,
centred, wrapped, header bold italic 12, Index tab.

DECISIONS TO KEEP
- A PO never mixes primary and secondary.
- Picture links in the sheet open without sign-in, so the app's picture store is open to
  anyone holding a link (my decision); profile pictures stay private.
- The sheet copy is one way.
- SL NO is a running count with no gaps; it is a position, not an identity.
- On the Samples screen a sample shows its number without the series prefix (LB-2466 shows
  as 2466); the real number is unchanged. On my Sample Export tab all numbers are digits only.
- Old designs and old samples were brought in on 25 Dec 2026 (989 old designs, 233 samples
  without a design number). N/A in designer means blank; collection may be blank.

NOT TO BUILD UNTIL I ASK
- The "working range" master (a date range or sample / design number range to declutter the
  live system).
- Multi-company (several real companies plus a demo company in this one app). The plan is in
  docs/FUTURE.md. Do not start it until I say so.

STILL OPEN
Rule for primary vs secondary; adding up the same fabric into one PO line; cloth photo on PO;
costing; received lots; production lots; who may write process remarks; a "Not required" tab
on Material lists; pictures directly in sheet cells instead of View links.

First, please check you can reach the folder and the database, read the docs, tell me in a few
lines where the project stands, and then wait for my next change.
