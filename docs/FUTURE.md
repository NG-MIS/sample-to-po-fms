# Future

Ideas and later work that are not part of the current step. Nothing here is promised
or scheduled. An item moves to `PROGRESS.md` when it is picked up.

Last updated: 29 Dec 2026

## To settle before going live

- Where the screens are hosted on the web. When that is decided, the web address must be added
  in the Supabase dashboard (sign-in settings) so that email links come back to it
- Email sending: Supabase's built-in email is meant for testing and only sends a few emails
  per hour. Before the whole team sets up sign-in, connect a proper email sender
- Phone use needs the app hosted on the web (or the computer's address opened from the phone
  on the same network); a phone cannot open `localhost` on the computer
- PDF export uses standard fonts, which cover English letters and numbers only. Text in Hindi
  or other scripts, and the rupee sign, will not print correctly in a PDF until a wider font is
  added (Excel and CSV exports are not affected). Needed before purchase orders with amounts
- Import for the user master cannot set pictures; avatars are added on screen
- Supabase can refuse passwords that are known to have leaked. It is switched off; consider
  switching it on in the Supabase dashboard (sign-in settings) before the whole team joins
- Pictures and voice notes that were uploaded for a form that was then cancelled, or removed
  from a sample later, stay in the file store. A clean-up job can remove them later
- Supabase plan: the free plan allows only 2 active projects, and "NG OWN ERP" is paused
  to make room for this one

- The copy of the trial data (`backup_20261216` in the database) can be removed once nobody needs it
- The 17 trial pictures and voice notes are still in the file store (16 Dec 2026)
- Not to be built until Nihal asks: the "working range" master (a date range or a sample / design
  number range that declutters the live screens)

## Multi-company (planned 29 Dec 2026, not started)

Nihal wants this app to serve more than one real company, plus a demo company for training,
the way his previous FMS does. Asked for on 28 and 29 Dec 2026; told to keep it as a future
note ("keep this as future note... first need a few changes in existing"). Nothing is built.

**How the previous FMS does it** (read from `NG SAMPLE FMS NEW`, its `tenancy-design.md` and
code): one database for all companies. Every entry carries a company stamp. A person is a member
of one or more companies with a role in each, and the database remembers which company the person
is in now. A rule on every list shows and accepts only the entries of that company. The switcher
changes that one setting and reloads the page; every switch is logged. Numbering, masters, name
and logo, and the picture folder are per company. An operator console creates companies and sets
their modules and expiry. DEMO was one of the companies.

**Size here** (measured on the live database, 29 Dec 2026): 56 lists, 98 routines, 107 access
rules, 37 "must not repeat" rules, 13 Google Sheet tabs, about 2,900 stored pictures.

**Stages.** Each ends with the live app working as before for Shree Ram Fashion.

| Stage | What |
|---|---|
| 0. Decisions | Settle the open choices below, one at a time |
| 1. Foundation | Company list, memberships with authority per company, the "company I am in" setting, the switch action with a log. Shree Ram Fashion created, everyone made a member |
| 2. Stamping | Every list gets the company stamp; existing entries stamped Shree Ram Fashion; new entries stamped by the database; the database hides other companies' entries |
| 3. Per-company rules | "Must not repeat" becomes "within the company"; sample, design, PO and lot numbering per company |
| 4. Routines | All routines gone through so each only finds and changes entries of the current company |
| 5. Pictures and sheet | New pictures under the company's own folder; a Google Sheet copy per company (script re-copied once) |
| 6. Screens | Switcher at the top, company name on screens, exports and PO papers, a small console to create a company and add its people |
| 7. Demo company | Copied masters and about 50 samples (a mix of old designs, running and approved), for training |
| 8. A real second company | Its numbering, masters and people |

**Safety.** Stages 2 to 4 rehearsed on a copy of the live database first. A backup before each
stage, each stage written so it can be undone. A leak test for every list and routine (a person in
company B tries to see and change company A's entries; all must fail). Risky stages outside
working hours.

**To decide in stage 0.** One login across companies with authority per company (as before)?
Masters per company, or some shared (colours, sizes)? Who may create a company and who may switch?
The name each company shows on the PO paper and exports.

**Time.** About six to eight working sessions; one to two weeks on the calendar with pushes,
approvals and the rehearsal.

**The lighter way that was also discussed** (suits a demo company only, not real companies): one
app with a switcher that points at a second, separate database holding the demo company, with a
"TRAINING" strip on every screen. Nihal chose it on 28 Dec, with all masters plus about 50 samples
to start with, then asked for real companies instead on 29 Dec. It could still cover training
before stage 7.

**Cost point.** The Supabase organisation (NG Production) is on the paid Pro plan and is not
Nihal's own account, so any extra database (a demo database, or the rehearsal copy) adds a monthly
charge to that organisation's bill. Claude's attempt to create one on 28 Dec was stopped by its
approval mode; no database was created. Nihal creates it in the dashboard, or approves it plainly,
when the time comes.

## Ideas

- **Follow-ups, comfort parts (offered 2 Jan 2027, not built):** quick-remark chips (Will dispatch tomorrow, Partly dispatched, Not answering); one note saved against several POs of the same vendor at once; a WhatsApp reminder message to the vendor listing what is pending.

- **Import of old CAD drawings (agreed possible 31 Dec 2026; build only when Nihal says).** Source: tab LB MAIN SHEET of the Google Sheet "NEW COST SHEET ARAFAT 2027" (196 filled blocks, 848 drawing rows; its NEW DESIGN NUMBER column holds sample numbers; 167 of 181 numbers are samples in the app, none with a drawing yet). Nihal will give the data in this header, one row per drawing row: `SAMPLE NO, SIZE, RATIO, DRAWING NAME, PARTICULARS, FABRIC TYPE, COMPONENTS, MSRMNT, PAINA, NO. OF PCS IN LAYER, NO. OF PANELS, EFFICIENCY`. Rows with the same sample, size, ratio and drawing name make one drawing. Build it like the old designs import: a check that lists every problem first, new sizes and particulars added to their masters first. Open points: samples without final approval Yes (27) or rejected (3), the 14 numbers not in the app, numbers with more than one block, and whether vendor, rate and ordered status of the sheet are wanted (they are not part of a drawing).
  - **Better source found the same day:** tab MAIN DATABASE of the Google Sheet "VER1 DRAWING PROGRAM": 2,515 drawing rows, already one row per drawing row, 401 designs (399 in the app; not 4180 and 4123) across 512 lots. It maps as: DESIGN NO. (match on it; SAMPLE NO. differs from the app on 9 designs), SIZE, RATIO (22*38 1:1, 22*30 1:0, 16*30 1:1 mostly), TYPE OF CUTTING = particulars (521 spellings, needs a mapping list), MAIN COMPONENT = components (all names are in the master; blank on 168 rows; on 295 rows a component the sample does not have), LAYER = msrmnt, NO. OF PCS = pcs in layer, PAINA, EFFICIENCY. It has no fabric type and no panels.
  - **Agreed with Nihal:** he fills FABRIC TYPE himself. NO. OF PANELS: he will try to fill it, and otherwise it is left blank on imported drawings (it is only stored and shown; nothing is worked out from it). The app refuses a drawing row without panels today, so the import needs its own allowance for old drawings.
  - **Working sheet made 31 Dec 2026:** Google Sheet "OLD CAD DRAWINGS FOR IMPORT" (https://docs.google.com/spreadsheets/d/1jGMlY4ao1zqhPdxUgQXXE6Ls4H7ZiAarMreVtXNeshI). Tab MAIN DATABASE is a copy of the source tab (2,515 rows, taken 31-12-26, not live). Tab IMPORT has the agreed header filled by formulas, with DRAWING NAME as "LOT <lot number>", and three reference columns at the end (DESIGN NO, LOT NO, SOURCE SL NO). Nihal types FABRIC TYPE and NO. OF PANELS there. SAMPLE NO is blank on 115 rows and differs from the app on some designs, so the import should match on DESIGN NO when it is filled.
  - **Still to decide:** the tab is per lot and the app keeps a drawing per sample and size; 80 designs have more than one lot and in 69 the drawing differs between lots. Latest lot only, or every lot as its own drawing named by its lot number?

- **PO form, more live figures (offered 30 Dec 2026, not built):** when a material can be ordered in parts, show "ordered before" and "still needed" on its line.

- 29 Dec 2026: speed. Every screen still reads all the data (about 55 lists, 1,255 samples and what hangs on them) the first time the app is opened, and again in the background on each screen. The deeper fix is for each screen to read only what it needs, or for the database to hand over a ready summary. Worth doing when the first load becomes a bother, or before many more samples come in.
- 29 Dec 2026: stock (inventory). Materials marked Not required stay on their lists, greyed out, so that stock can later be picked against them (Nihal: "when we add our inventory we can select from there"). Not built, not explained yet.
- 29 Dec 2026: the screen checks of this change were run in a throw-away copy and are not kept in the project. Keeping the checks in the project (so every change runs all of them) would be worth doing.

## The production side, as told by Nihal on 25 Nov 2026 (not built yet)

Order agreed: wishlist (built 25 Nov 2026, Project Bible 2.3), then CAD and the primary
accessory list (built 25 Nov 2026, Project Bible 2.4 and 2.5), then the material lists and
purchase orders (built 25 Nov 2026, Project Bible 2.6 and 2.7).

**Still to come, as told so far**
- What happens to received lots next (stock, issue to production).
- The photo of the cloth on POs.
- The rule for primary and secondary.
- A change to the secondary accessory pending screen.
- Costing.
- Production lots and lot numbers.

**Material lists and purchase orders (told on 25 Nov 2026; built, see Project Bible 2.6 and 2.7)**
- Every wishlist item has four material lists: primary fabric, secondary fabric, primary
  accessory, secondary accessory.
- Each list has two statuses: Updated (filled and confirmed) and Ordered (every item has a PO
  raised or is marked Not required).
- Primary accessory: a button brings in the primary accessory list of that sample + size +
  ratio when one exists; the person reviews it and edits if needed.
- Fabric lists: picked from the CAD drawings of the wishlist item's sample, size and ratio (rows marked
  Primary or Secondary).
- Secondary accessory list: created by hand.
- From a material list: raise a PO for the items required, or mark an item Not required
  (already in-house, or not needed at all).
- Open order: an order outside the material list, to reorder something lost or to add a new
  item that was not on the list.
- Order of work: primary fabric first. Raising its PO or marking it Not required puts the
  wishlist item on three pending screens: primary accessory, secondary fabric and secondary
  accessory. The secondary accessory pending screen will be changed later.

**Wishlist**
- A sample with final approval Yes is approved for production and goes to the wishlist.
- Each wishlist entry needs size, ratio and the quantity to take into production. All three
  are required.
- The first entry of a sample is NEW, with an id like `LB-3001-NEW`. Later entries are
  repeats: `LB-3001-REPEAT-1`, `-2`, and so on.
- At the time of approval the approver may create the entries right there, several at once
  (the first NEW, the rest REPEAT-1, REPEAT-2...). If they do not, the sample shows on a
  separate screen as newly approved, waiting to be added to the wishlist.
- An "Add to wishlist" screen adds repeats for samples that were in the wishlist before;
  several lots can be created at one time.
- One sample can have several production lots, even at the same time. Production refers to
  design number and lot number everywhere.

**Sizes and ratio**
- Sizes 22 to 38, even sizes only: 9 pieces in a full set.
- Two segments: 22-30 (5 pieces) and 32-38 (4 pieces).
- Ratio = sets of 22-30 : sets of 32-38. 1:1 = 9 pieces (usual), 1:0 = 5, 2:1 = 14, 1:2 = 13.

**CAD drawing**
- For each fabric of a garment, all the parts cut from that fabric (for every component it is
  used in) are drawn together in one CAD drawing. The fabric is layered, the drawing placed on
  top, and the parts are cut.
- The CAD department makes the drawings; a sample can have many.
- Every wishlist entry uses the drawings of the same sample, size and ratio by itself (changed
  27 Nov 2026; before that a drawing had to be assigned). One wishlist id can have several
  drawings, all used together.
- Clean-up to do: remove the unused `cad_wishlist` table and its two assigning functions.
- Entries with no drawing show on a "Pending drawing" screen.

**Final material list**
- Fabrics are primary or secondary, and accessories are primary or secondary. The team
  assigns this; the rule is still to come from Nihal.
- The fabric and accessory lists entered during sampling are only a draft.
- To raise a PO, every wishlist item needs its final material list. While making the CAD
  drawing, the CAD department updates the final primary accessory list; there is exactly one
  per wishlist id, even when it has several drawings.

**Still open (ask Nihal)**
- The rule for primary and secondary.
- Whether a wishlist entry counts as "has its drawing" only when every fabric has one.
- Costing: mentioned as related to CAD, not yet explained.
