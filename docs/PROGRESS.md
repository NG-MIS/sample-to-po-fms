# Progress

What is done, what is being worked on, and what comes next. Updated with every change.

Last updated: 30 Dec 2026

## Now

**The system is live from 16 Dec 2026.** The trial data was cleared; people and sign-ins were kept.

Before the first live sample, authority All fills the masters again (all are empty): Components,
Product types, Collections, Sizes and ratios (with single sizes and pcs of each size), Fabrics,
Fabric vendors, Accessories, Primary accessories, Accessory vendors, Colours, References, Processes,
Vendors, Wash types, and the lot series in Numbering. The sample series (LB from 3000, VM from
100000), the design number start (4500) and the PO start (501) are in place and can still be changed.
Sizes and ratios, or any other master, can be put back from the copy of the trial data if wanted.

Still to do by Nihal: remove the 17 trial pictures and voice notes in the Supabase dashboard
(Storage > samples), if they are not wanted; test one new sign-up through the new email sender
(set up 15 Dec 2026, limit now 30 emails an hour, not yet tested with a real email).

Notes from before go-live:

Receiving, lot numbers and follow-ups are built (26 Nov 2026). Waiting for Nihal to try them.

To try them: put the store people in departments "Fabric store" and "Accessory store"
(both already created), add at least one fabric lot series and one accessory lot series in
Masters > Numbering, and check the receiving allowance there (10% to start).

Material lists and purchase orders are built (25 Nov 2026). Waiting for Nihal to try them.

To try them, authority All sets two things in Masters > Numbering, under Purchase orders:
the starting PO number (needed before the first PO) and the fabric tolerance %. Sizes and
ratios now has "Pcs of each size"; the existing rows were filled in (1:2 and 2:1 by segment,
the rest 1 of each). Fabric vendors and Accessory vendors must hold the vendors to order from.

Earlier notes:

Step 3 (process log, piece completion, stage images, approval) is built. Waiting for Nihal
to try it against the real database.

To try step 3 the masters need: at least one process and one vendor, a person in department
Management (to approve), and a person with Department(s) authority that includes Sample
(to mark pieces completed). Authority All can do all of it in the meantime.

Before a sample can be created, the masters need: at least one series in Numbering, at
least one active person in department Sample with the role Designer, and at least one
component in Components. Product types and Collections already hold Nihal's starting
entries. The one sample created before components and category details existed (LB-3000)
has none; they must be picked the next time it is edited.

Next to discuss: the CAD stage (CAD drawing and its approval).

## Done

| Date | What |
|---|---|
| 2-1-27 | Details blocks in the modern strip layout everywhere. Looked at in a browser with stand-in data: sample Details (PC and phone), opened wishlist item, Numbering. Screen checks 55 of 55, build passes. |
| 2-1-27 | Vendor code optional, name shown when there is no code; 15 fabric vendors and 11 accessory vendors in from files; demo POs 501 and 502 removed. Read back from the database; screen checks 55 of 55, build passes. Not looked at in a browser. To do when the codes come: put the codes on the existing vendors (the import only adds new names today). |
| 2-1-27 | Add several at once in masters and in New sample (folded bars, + Add another); Replace picture on the concept picture for authority All. DB trial 3 of 3 (undone), screen checks 53 of 53, build passes; the vendor box with bars and the bottom of the New sample box looked at in a browser with stand-in data. |
| 2-1-27 | Follow-ups: "follow up again on" date, open to everyone who sees the PO, removal by authority All, follow-ups for sample pieces out at a vendor, Follow-ups screen, sheet tabs. DB trial 11 of 11 as a signed-in person (undone), screen checks 50 of 50, build passes; Follow-ups screen and PO box looked at in a browser with stand-in data (PC and phone width). Not looked at: the sample box and Process log button in a browser. |
| 1-1-27 | Process tab opens in two groups (no process running / process running); vendors master filled from file; RKVK removed from process vendors. Screen checks 47 of 47, build passes. |
| 1-1-27 | Fix: saving a vendor said "You do not have permission" because the screen was not yet allowed to save the two new boxes (processes, in-house or out-house). Allowed now (migration `20270101101500_vendor_processes_may_be_saved.sql`); tried as a signed-in authority All person: edit and add both save (undone). Lesson: a new box on a master needs its save permission in the same change. |
| 1-1-27 | Send both pieces to a process in one go; vendors tied to one or more processes; in-house or out-house on vendors. DB trial 7 of 7 (undone), screen checks 46 of 46, build passes. Not looked at in a real browser. |
| 1 Jan 2027 | First wash type on sending to a wash is a tick list of several. Database rules 7 of 7 on live inside a trial that was undone. Screens checked with stand-in data |
| 31 Dec 2026 | Names in capitals everywhere (database rule on 19 lists) and comma-typed names split in tick lists. Tried first on live inside a trial that was undone, then applied; read back: no master name is left outside capitals. Screens: 44 checks with stand-in data (2 new). One older check (the next screen showing kept data) fails now and then because of its own timing, not the app; it passes on rerun |
| 31 Dec 2026 | Inside of the list boxes made modern: start cards on the empty CAD accessory list, tidy bars for button rows, one dashed Add button. 42 checks with stand-in data pass, the app builds. Looked at in a real browser with stand-in data: the CAD accessory list box empty and with a line on a computer, and empty at phone width |
| 31 Dec 2026 | Modern look for every popup box; start cards on an empty material list. Screens: 42 checks with stand-in data pass, and the app builds. Looked at in a real browser with stand-in data: the primary accessory list box empty and with a line on a computer, empty at phone width, and the New CAD box. Not looked at: every other popup one by one |
| 31 Dec 2026 | Demo PO-501 deleted from live after Nihal's yes; PO counter back to 501. Read back afterwards: no PO left, the demo sample, 3 drawings, 2 wishlist items and 5 materials all there |
| 31 Dec 2026 | Bug fixed: two drawings of one sample could have the same name. Database rule tried on live inside a trial that was undone; form checked with stand-in data |
| 30 Dec 2026 | PO from a list: live figures as a strip on top and labels on each line, also on Raise all POs. Screens: 41 checks with stand-in data pass (1 new), and the app builds. Not checked: a real browser and the phone view, accessory POs by hand (the check is on a fabric PO) |
| 30 Dec 2026 | Mark completed STAGE as one sign from the Symbols master (circle, triangle). Checked with stand-in data |
| 30 Dec 2026 | Samples with final approval No are off the work tabs, like closed ones. Checked with stand-in data |
| 30 Dec 2026 | Mark completed tab: STAGE column (1st pending, 2nd pending) for grouping. Checked with stand-in data |
| 30 Dec 2026 | The designer of a sample can mark its pieces completed. Database rule tried on live inside a trial that was undone; screens checked with stand-in data |
| 30 Dec 2026 | One short saved-message strip for the whole app; authority All people in the designer list; designer of LB-2497 to LB-2500 changed to Nihal. Screens: 38 checks with stand-in data pass (2 new, 2 extended), and the app builds. Database: the designer rule was read back on live (the 4 active authority All people now qualify, a plain person does not). Not checked: the strip in a real browser and on a phone, and the words of each message one by one (only the piece-completed ones are in the checks) |
| 30 Dec 2026 | Bulk design numbers: tick boxes and the suggested run removed; numbers are typed straight into the rows and only filled rows are saved. Screens: 36 checks with stand-in data pass, and the app builds |
| 30 Dec 2026 | Design numbers in bulk on the Design no tab, for authority All, for every sample without a number that is not rejected, whatever its stage. Database rules 9 of 9 passed on the live database inside a trial that was undone (nothing left behind; the design number run still starts at 4500). Screens: 37 checks with stand-in data pass (5 new), and the app builds. No design number was given by Claude: Nihal does the real assigning |
| 29 Dec 2026 | Fixed the Maybe remark strip shown as one narrow tall column on a computer (layout only; the stand-in checks cannot see layout, so this one is confirmed only by reading the style rules) |
| 29 Dec 2026 | Maybe tab on a computer shows the Maybe remark under each bar (1 new screen check with stand-in data, 32 pass). Not seen on the real app by Claude |
| 29 Dec 2026 | Back button and Alt + B on every screen; screens after the first open at once from the data already read and refresh in the background; tabs show … while reading (4 new screen checks with stand-in data, 31 pass). The speed on the real app and connection was not measured |
| 29 Dec 2026 | CAD master on every new wishlist entry with pending tasks in the pick-list; Primary or Secondary on the designer's fabric and accessory lines; the designer's suggestions as chips on the four material lists. Database rules 10 of 10 passed on the live database inside a trial that was undone. Screens: 27 checks with stand-in data pass (4 new), and the app builds. Three CAD masters: MOINUR MOLLA and JAHIRUL ISLAM added as names with no sign-in; ARAFAT SK, already in the user master, given department CAD and designation CAD master after Nihal confirmed he is ARAFAT SHEIKH (his name was left as it is). The first database send got no approval in time and changed nothing; the second went through |
| 29 Dec 2026 | Samples bar: OLD DESIGN and PRE-APPROVED columns hidden for everybody, also where a saved choice of columns had them shown (1 new screen check, 23 pass) |
| 29 Dec 2026 | Four more changes: Fill fabric on every drawing in Material lists; the picture of a piece in the Mark completed box; Samples lists show only samples of the last 4 months or still ongoing (search finds the rest, authority All can list all; 314 of 1,255 listed today); signs on the sample bar with 13 new Symbols, Old and Pre-approved marks off the bar. Screens: 22 checks with stand-in data pass (6 new), and the app builds. The picture editor and camera were stood in for in the check (they need a real browser). Not seen by Claude: the phone view and the real app |
| 29 Dec 2026 | Eight changes agreed and built together: final approval back to initial; Material lists as bars with the lists inside; Raise all POs with a WhatsApp message per vendor; Not required greyed and kept; copy an empty list from the earlier item; every list can be confirmed at any time; CAD accessory list from Material lists; a PO takes the confirmed list as it is. Database rules 12 of 12 passed on the live database inside a trial that was undone (nothing left behind). Screens: 16 checks with stand-in data pass, and the app builds. Not seen by Claude: the phone view and the real app in a browser. The first database send got no approval in time and changed nothing; the second went through |
| 29 Dec 2026 | Multi-company: looked at how the previous FMS handles companies, wrote the plan into `FUTURE.md` (not started, at Nihal's word). New `docs/CHAT_OPENER.md`: the text to paste to start a new chat |
| 28 Dec 2026 | Samples screen: short sample number and a hidden SERIES column (14 new screen checks with stand-in data, 233 pass in all) |
| 28 Dec 2026 | Demo entries of 26 Dec removed from the live database at Nihal's request: on old design 2903 (sample 1) the 2 wishlist items (1-NEW, 1-REPEAT-1), CAD drawing 1-CAD-1, its primary accessory line, 3 material lists with 4 items and PO-501; PO numbering set back so the first real PO is PO-501. The old design itself and the masters added that day were kept. No code or structure change |
| 26 Dec 2026 | Maybe remark banner on the phone bar of a sample (5 new screen checks with stand-in data, 219 pass in all). Not seen on a real phone by Claude |
| 26 Dec 2026 | Maybe tab on the Samples screen (10 new screen checks with stand-in data, 214 pass in all) |
| 25 Dec 2026 | **Upload of the history done by Nihal: 1,222 rows in (989 old designs, 233 samples without a design number), 2,707 pictures, none refused.** Then fixed the 1,000-row cut on every list. Screen checks 204 of 204 with stand-in data cut at 1,000 like the real database; the fault was reproduced first (4 checks failed on the old build) |
| 25 Dec 2026 | Import button: fixed the growing total (1 new screen check; old designs, masters import and Mumbai samples checks pass, 79 of 79) |
| 25 Dec 2026 | Import: a running sample may have a designer who is not a current designer. Database rules 5 of 5 passed on the live database and were undone; import screen checks 62 of 62 with stand-in data |
| 25 Dec 2026 | Import: a running sample may have no collection. Database rules 4 of 4 passed on the live database and were undone; import screen checks 62 of 62 with stand-in data |
| 25 Dec 2026 | Import old designs reads N/A in DESIGNER as blank (1 new screen check; the import checks pass, 61 of 61) |
| 22 Dec 2026 | SL NO without gaps on all 31 lists. The change checked every list as it ran; 12 of 12 rule tests passed on the live database and were undone (nothing left behind) |
| 19 Dec 2026 | Fixed the sample number written downwards beside a Pre-approved mark (seen by Nihal on LB-2480). Checked at two computer widths with stand-in data |
| 19 Dec 2026 | Pre-approved samples and a design number that can be typed. Database rules: 16 of 16 passed on the live database and were rolled back (nothing left behind). Screens: 25 new checks with stand-in data, 197 pass since go-live. Not yet done on the live app by a person: creating one real pre-approved sample |
| 18 Dec 2026 | Take photo: wider check for a touch screen, after it did not show on Nihal's phone. Seen on a phone-size stand-in screen in the Images tab and in an opened sample; his own phone still to confirm |
| 18 Dec 2026 | Edit shown as a gear sign on every screen, through one shared button (7 new screen checks, 172 pass since go-live). Seen on screen: a master and Samples; the other screens use the same button but were not each opened |
| 18 Dec 2026 | Phone: tabs as one button that lists them on a tap; Take photo beside every picture button (23 new screen checks with stand-in data, 165 pass since go-live). The camera itself can only be tried on a real phone |
| 17 Dec 2026 | Plain messages about access: a tab from a link that is not the person's, and an empty list that may be empty because of access (16 new screen checks with stand-in data, 142 pass since go-live). Not seen on the real app with a real limited person |
| 17 Dec 2026 | Import of old designs and of samples still running; Old mark; Wishlist > Old designs; design numbers with letters; taken numbers skipped; long lists drawn 200 rows at a time (40 new screen checks with stand-in data, 126 pass for the changes since go-live; speed measured with 1,000 and 5,000 old designs). 20 database rule checks passed on throw-away entries that were removed again (run after Nihal approved the test). Not yet tried with a real file |
| 17 Dec 2026 | PCS type written with a space (2 PCS) in the app and in the Sample Export tab |
| 16 Dec 2026 | TIMES USED on the Mumbai samples list, with the samples on hover; the same count in the References box (16 new screen checks with stand-in data, 86 pass for the changes of the day). The database rule checks for the count were written but not run: the database asked Nihal to approve them and got no answer |
| 16 Dec 2026 | Import of Mumbai samples with a PICTURE LINK column: the picture is copied into the app at import (20 new screen checks with stand-in data, 70 pass for the two changes of the day). Not yet tried with a real Google link |
| 16 Dec 2026 | References of a sample can be earlier samples (found by sample number or design number) as well as Mumbai samples, in one box; the master References renamed Mumbai samples (18 database rule checks; 50 screen checks with stand-in data, at computer and phone size) |
| 16 Dec 2026 | Go live: trial data and trial masters cleared, people kept, numbering back to its starting numbers, a copy kept in the database (first database change after the move; people, sign-ins and roles checked equal before and after) |
| 15 Dec 2026 | Own email sender connected for sign-up and password emails (by Nihal, in the dashboard); the hourly limit went from 2 to 30. Not yet tested with a real email |
| 23 Nov 2026 | Decided the build: React screens, Supabase database, fresh project |
| 23 Nov 2026 | Supabase project "SAMPLE TO PO FMS" created (Mumbai) |
| 23 Nov 2026 | React starter set up in the project folder, with version history |
| 23 Nov 2026 | Starter page confirmed "Connected to the database" on the office computer |
| 23 Nov 2026 | GitHub repository `NG-MIS/sample-to-po-fms` created |
| 23 Nov 2026 | Project notes added (bible, progress, future, decisions) |
| 23 Nov 2026 | Project uploaded to GitHub for the first time |
| 23 Nov 2026 | Sample creation headers agreed; DESIGNER pick-list = department "Sample" + role "Designer" |
| 23 Nov 2026 | Step 1 database: three small lists, user master, sign-in rules, private avatar store (19 rule checks passed) |
| 23 Nov 2026 | Step 1 screens: sign-in, user master, departments, designations, roles |
| 23 Nov 2026 | Reusable building blocks: table, popup, picture viewer, picture upload, pick-list (45 screen checks passed with stand-in data) |
| 23 Nov 2026 | First sign-in set up by Nihal on the real database (sign-up and email confirmation worked) |
| 23 Nov 2026 | Step 2 database: numbering master, references, samples, remarks, private file store (33 rule checks passed) |
| 23 Nov 2026 | Step 2 screens: Numbering, References, Samples with new, view and edit; remarks with text, voice and pictures (37 screen checks passed with stand-in data) |
| 23 Nov 2026 | Column selector on every list, and phone layout for every screen (38 more screen checks passed with stand-in data, at computer and phone size) |
| 24 Nov 2026 | Group by two levels on every list, folding side menu, emerald theme (31 more screen checks passed; all 151 screen checks pass with the new theme) |
| 24 Nov 2026 | Export to PDF, Excel and CSV on every list; import with template on every master (40 more screen checks passed with stand-in data; 191 in total) |
| 24 Nov 2026 | Clicking a row in a master opens Edit (14 more screen checks passed; 205 in total) |
| 24 Nov 2026 | Sample form tested by Nihal on the real database (prefix, designer and picture upload preview work); form rearranged into balanced sections |
| 24 Nov 2026 | Picture editor on every upload: rotate, crop, compress (23 more screen checks passed; 228 in total) |
| 24 Nov 2026 | Pictures fill the popup and the editor preview (9 more screen checks passed; 237 in total) |
| 24 Nov 2026 | First real sample created by Nihal: sample number, picture upload and save all work on the live database |
| 24 Nov 2026 | Components master and required COMPONENTS on samples (17 database rule checks passed; 244 screen checks pass in total) |
| 24 Nov 2026 | Category details on samples: PCS type, denim type, product type, collection (17 database rule checks passed; 255 screen checks pass in total) |
| 24 Nov 2026 | Step 3 database: processes, vendors, process log, completion, stage images, approvals with history (51 rule checks passed) |
| 24 Nov 2026 | Step 3 screens: sample detail with all actions, Process log, two masters (49 new screen checks, as five different kinds of person; 308 screen checks pass in total) |
| 24 Nov 2026 | Work tabs on the Samples screen: Process, Mark completed, Images, Approval (37 new screen checks; 345 pass in total) |
| 24 Nov 2026 | Approval rules revised: repeatable initial approval, changes-requested count, No closes the sample (35 database rule checks; 22 new screen checks, 369 pass in total) |
| 24 Nov 2026 | Reference pictures in Masters, several references per sample, Tags master and #tags on samples (26 database rule checks; 10 new screen checks, 379 pass in total) |
| 24 Nov 2026 | Series name in Numbering, shown on the sample form in place of the prefix (380 screen checks pass in total) |
| 24 Nov 2026 | Fabric list of a sample, Fabrics tab, Fabrics and Fabric vendors masters (24 database rule checks; 42 new screen checks, 424 pass in total) |
| 25 Nov 2026 | Fabrics tab: one row per sample with fabric status Pending, Incomplete, Completed (426 screen checks pass in total) |
| 25 Nov 2026 | Process and Mark completed tabs: one row per sample (427 screen checks pass in total) |
| 25 Nov 2026 | Design number assignment and the accessory list of a sample (31 database rule checks; 46 new screen checks, 475 pass in total) |
| 25 Nov 2026 | Wishlist: Sizes and ratios master, entries at final approval or later, Wishlist screen (29 database rule checks; 43 new screen checks, 520 pass in total) |
| 25 Nov 2026 | CAD drawings (table view, new, copy, assign to wishlist, fabric by sample people) and the primary accessory list with size groups (41 database rule checks; 69 new screen checks, 591 pass in total) |
| 15 Dec 2026 | Supabase project transferred to another organisation (same address, keys and data; counts checked equal before and after) |
| 9 Dec 2026 | Google Sheet copy: twelve tabs read by a script in the sheet with a key made in Masters (7 database rule checks; 7 new screen checks, 1230 pass in total) |
| 9 Dec 2026 | Default promise days per kind of PO in Numbering; Wash types master, two wash types and remarks when sending a piece to a process (13 database rule checks; 22 new screen checks, 1223 pass in total) |
| 5 Dec 2026 | Bars line up like a table on computer and phone: shared columns down the list, one line inside a bar (22 new screen checks, 1195 pass in total) |
| 5 Dec 2026 | Phone layouts: All samples / Completed / Running bars as two banners and three columns; Process, Mark completed, Fabrics, Accessories, Approval and Design no bars arranged as asked (2 new screen checks, 1174 pass in total) |
| 4 Dec 2026 | Phone: sample number as a banner on top of each bar in the Samples work tabs; PO copy button as a sign with the message on hover (1 new screen check, 1172 pass in total) |
| 4 Dec 2026 | Copy WhatsApp message button on every PO bar (2 new screen checks, 1171 pass in total) |
| 4 Dec 2026 | Purchase orders split into Fabric POs and Accessory POs, each with Primary, Secondary, Open orders, All and PO lines; POs as bars; a PO is either primary or secondary; vendor name off the screen; every date as D-M-YY (3 database rule checks; 8 new screen checks, 1169 pass in total) |
| 4 Dec 2026 | Samples, Fabrics and Accessories tabs: fabrics, components without fabric and accessories as counts with the list on hover (checks changed, 1161 pass in total) |
| 4 Dec 2026 | Material lists: CAD drawings as a count with the drawings on hover; list status and progress as one sign with the details on hover, on every tab (1 new screen check, 1161 pass in total) |
| 4 Dec 2026 | Samples work tabs (Process, Mark completed, Images, Fabrics, Accessories, Approval, Design no) as bars, with designer, product type and collection inside; bar buttons take the room they need; phone bars use the full width (2 new screen checks, 1160 pass in total) |
| 4 Dec 2026 | Samples screen: the Wishlist column shows the count, with the items on hover (1 new screen check, 1158 pass in total) |
| 4 Dec 2026 | Wishlist screen as bars: number, image, type, size, ratio, qty, CAD accessory list Yes/No and an Order and a Received sign for each of the four lists on the bar, everything else inside; Symbols master with a sign and a colour per meaning (7 database rule checks; 26 new screen checks, 1157 pass in total) |
| 3 Dec 2026 | Secondary fabric shown in the primary fabric list; other lists wait for one primary fabric; drawing viewed and edited from the list with a trail back; Confirmed and Part PO raised statuses (18 new screen checks, 1131 pass in total) |
| 3 Dec 2026 | Colour specific: Base or Neutral only, with the neutral colour named (4 database rule checks; 3 new screen checks, 1113 pass in total) |
| 3 Dec 2026 | Instructions behind i buttons everywhere; primary accessory chips bold in amber and pista; Not required moved underneath (4 new screen checks, 1110 pass in total) |
| 30 Nov 2026 | Material lists open as a short list with details on click; Not required on each PO row (5 new screen checks, 1106 pass in total) |
| 30 Nov 2026 | Entered by and time on CAD drawings and their lists (2 new screen checks, 1101 pass in total) |
| 30 Nov 2026 | Wishlist quantity always in full sets, raised to the next full set by itself (3 database rule checks; 4 new screen checks, 1099 pass in total) |
| 29 Nov 2026 | PO short list: rows no taller than what is in them (the length pick was stretching its row); View and Edit side by side (1 new screen check, 1095 pass in total) |
| 29 Nov 2026 | PO as a short list with View and Edit, wishlist qty and ≈ pcs on the PO, primary accessories straight to the PO, PO confirmation with WhatsApp message, vendor WhatsApp number, drawing-changed notice on fabric lists, hover details on CAD and wishlist (7 database rule checks; 43 new screen checks, 1094 pass in total) |
| 29 Nov 2026 | CAD drawings: heading bands of the drawings in alternate colours (1 new screen check, 1051 pass in total) |
| 29 Nov 2026 | Alternate row colours everywhere, drawing names, physical piece or concept on references, concept image from a reference, primary accessory chips with counts, reference counts, accessory ticks on top (6 database rule checks; 25 new screen checks, 1050 pass in total) |
| 28 Nov 2026 | Process remarks screen and section (remarks tagged to departments and processes, with text, voice and pictures); voice notes limited to 90 seconds except for authority All (12 database rule checks; 22 new screen checks, 1025 pass in total) |
| 28 Nov 2026 | Not required for secondary fabric (from the drawing), primary accessory (CAD team) and secondary accessory (in place of a list) (8 database rule checks; 1003 screen checks pass in total) |
| 28 Nov 2026 | By-product consumption on CAD rows, counted in the cloth of the fabric material list (7 database rule checks; 988 screen checks pass in total) |
| 28 Nov 2026 | Accessory pending tab, sums in number boxes, bring in accessory list from another size, Yes and send to CAD, secondary accessory tick list, type-in pick-lists, all CAD columns required (10 database rule checks; 980 screen checks pass in total). Send to CAD changed to its own step beside the two approvals |
| 28 Nov 2026 | Primary accessories master; primary accessory list by ticking from the master, all tables at once, details now or later with a marker (8 database rule checks; 29 new screen checks, 931 pass in total) |
| 28 Nov 2026 | Pieces completed in order, Neutral colour, .87 in number boxes, No. of pcs in layer from the master (9 database rule checks; 9 new screen checks, 902 pass in total) |
| 27 Nov 2026 | PO Qty box divides itself as colours are picked, until a qty is typed (893 screen checks pass in total) |
| 27 Nov 2026 | PO qty divided between colours, not multiplied (3 new screen checks, 892 pass in total) |
| 27 Nov 2026 | Side menu stays in place on scroll; PARTICULARS column on fabric material lists (4 new screen checks, 889 pass in total) |
| 27 Nov 2026 | Fabric pending: All and Partly filled views; a CAD waits until fabric, vendor and rate are on every row (4 new screen checks, 885 pass in total) |
| 27 Nov 2026 | One drawing per fabric material list, with a Drawing dropdown when there are several (17 new screen checks, 881 pass in total) |
| 27 Nov 2026 | Wishlist items pick up the CADs of their sample, size and ratio by themselves; assigning removed (5 database rule checks; 864 screen checks pass in total) |
| 27 Nov 2026 | Approved samples without a wishlist item in Pending drawing, used counter on each CAD, message boxes for CAD creation and assigning (13 new screen checks, 871 pass in total) |
| 27 Nov 2026 | New CAD from Pending drawing is assigned to the clicked wishlist item on saving (5 new screen checks, 858 pass in total) |
| 26 Nov 2026 | CAD components and efficiency, accessory colour choice, same pcs per size group, sample picture on the CAD form, Send to process from the Process log, created message, image first, column choices kept per person, Tab in pick-lists (18 database rule checks; 853 screen checks pass in total) |
| 26 Nov 2026 | All, Completed and Running tabs on Samples and Process log; sample bars lined up; data centred and wrapped on every list (815 screen checks pass in total) |
| 26 Nov 2026 | Screen search in the side menu with Ctrl+K (14 new screen checks, 803 pass in total) |
| 26 Nov 2026 | Receiving of POs: two receiving screens, receipts in parts, lot numbers, mark complete, follow-ups, lot series and receiving allowance in Numbering (45 database rule checks; 55 new screen checks, 789 pass in total) |
| 26 Nov 2026 | Masters as tabs of one screen; CAD form starts with 5 rows and drops empty ones (17 new screen checks, 734 pass in total) |
| 26 Nov 2026 | Samples screen accordion style: collapsible sample bars and collapsible sections inside a sample (35 new screen checks, 717 pass in total) |
| 25 Nov 2026 | Material lists (four per wishlist item) and purchase orders, with open orders, PO PDF, Colours master, PO numbering and fabric tolerance (50 database rule checks; 88 new screen checks and 3 added to the wishlist checks, 682 pass in total) |

## Next, in order

1. Nihal tries the new Material lists bars, Raise all POs and Change to initial on the live app (computer and phone)
2. What happens to received lots next (issue to production, stock)
3. Costing (mentioned, not explained yet)
4. Production lots and lot numbers

## Open questions

- Sample Export tab of the sheet copy: BRAND is still worked out from the prefix, and SAMPLE NUMBER takes the digits at the end. Both are wrong for imported numbers (no prefix, letters). To do once the Samples tab has its BRAND column: read BRAND from it, and give the tab a plain "number without prefix" to read.

- Answered 27 Nov 2026: the wishlist quantity is for all colours together. The PO qty is the total
  of the line and is divided between the colours.
- The rule for which fabric or accessory is primary and which is secondary (Nihal: "i will share the rule later").
- Several drawing rows with the same fabric come to the list as separate lines, and so as separate
  PO lines. Should the same fabric from one vendor be added up into one line?
- The photo of the cloth on POs (skipped for now).
- How the secondary accessory pending screen is to change (29 Dec 2026: it now lists an item from the start, like the other pending tabs; anything more is still to come from Nihal).
