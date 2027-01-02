# Project Bible: Sample to PO FMS

The single source of truth for this project. If this file and anything else disagree,
this file is fixed first. It is updated with every change, in the same save as the change.

Last updated: 30 Dec 2026

---

## 1. What this system is

One system that follows a style from the first sample all the way to materials arriving.
At any moment, anyone can pick a sample and see where it is stuck, or pick a purchase
order and see what has been received and what is still pending.

It is a fresh build, not the next version of the earlier sample system.

## 2. The flow

| Stage | What happens | Detail status |
|---|---|---|
| 0. Masters and sign-in | People, departments, designations and roles are kept; people sign in | Built (step 1) |
| 1. Sample | A sample is created and moves through its steps, each step tracked | Sample creation built (step 2, see 2.1). Process log, completion, stage images and approval built (step 3, see 2.2) |
| 2. Wishlist and CAD | An approved sample goes to the wishlist and gets its design number; the CAD drawings and the primary accessory list are made | Built (see 2.1c, 2.3, 2.4, 2.5) |
| 3. Material lists and purchase orders | The four lists of every wishlist item are filled and confirmed, and POs are raised from them | Built (see 2.6, 2.6a, 2.7) |
| 4. Receiving | Materials arrive against the purchase order, fully or in parts | Built (see 2.8) |

Each stage is filled in here as it is discussed and agreed, one step at a time.

### 2.1 Sample creation (built)

| Header | How it gets filled |
|---|---|
| SL NO | Automatic running number with no gaps: the highest in the list plus one; entries move up when one is deleted (22 Dec 2026) |
| TIMESTAMP | Automatic, the moment of saving |
| ENTERED BY | Automatic, the signed-in person |
| SAMPLE NO | Automatic. The person picks a series by its NAME; the system makes the number from that series' prefix and its next number |
| CREATION DATE | Chosen by the person, defaulting to today. Earlier dates allowed, future dates not |
| DESIGNER | Required. Picked from active people whose department is "Sample" and who hold the role "Designer" |
| COMPONENTS | Required, at least one. Several can be picked from the Components master |
| PCS TYPE | Automatic. The number of components: 1 PCS, 2 PCS, 3 PCS and so on, with a space (from 17 Dec 2026; before: 2PCS). Not stored, always worked out |
| DENIM TYPE | Required. Denim or Non denim (a fixed choice, not a master) |
| PRODUCT TYPE | Required. Picked from the Product types master |
| COLLECTION | Required. Picked from the Collections master |
| CONCEPT IMAGE | Required. Uploaded picture, clickable |
| REFERENCES | Optional. One or more, of two kinds, picked in one box that is typed into: **Mumbai samples** (the list in Masters, each with its own picture; none can be added from the sample form) and **earlier samples** made in this system, found by sample number or design number. Every choice is named with its kind and shows its picture. See "References of a sample" below |
| TAGS | Optional. One or more #tags from the Tags list. A tag that is not in the list yet can be typed on the sample form and is added to the list when the sample is saved |
| REMARKS | Optional. Any number of typed notes, voice notes and pictures |

**References of a sample (from 16 Dec 2026).** The References box offers the Mumbai samples first (the least used first, with the
number of samples each is used on), then every other sample, the newest first, written as `LB-2466 · Design 4500 · Sample`
(the design number only once it has one). Typing a sample number, a design number or the name of a Mumbai sample narrows
the list. **Any sample can be picked**, also a closed one and one the person cannot open (another designer's): of such a
sample only the number, the design number and the current picture are given out. A sample cannot be its own reference.
The picture shown for a sample reference is its highest stage image, and the picture of either kind can be taken as the
concept image. On a sample both kinds show together under References, Mumbai samples first.

**Sample number.** Prefix, a dash, then the number with no padding: `LB-2323`, `VM-511`,
`ABC-100023`. Each prefix is its own series in the Numbering master, with its own starting
number. A number is given out exactly once, with no gaps, and never changes afterwards.
Once a series has been used, its prefix and starting number are locked. Every series also has
a name, which is what the sample form shows when choosing the series; the name can be changed
at any time and each name is used once.

**Who can do what with a sample.**

| Action | Who |
|---|---|
| Create | People with the role Designer, or authority All |
| Change after saving | Authority All only. The sample number never changes |
| Delete | Nobody |
| See | All: every sample. Self: samples they entered or are the designer of. Department(s): also samples whose enterer or designer belongs to one of their departments |

**Names the system depends on.** The department "Sample" and the role "Designer" are created
automatically and cannot be renamed or switched inactive, because they decide who is a designer.

Pick-list pattern for the whole system: each people pick-list is defined as "department X plus role Y".
Adding a person to the user master with that department and role makes them appear automatically.

### 2.1x Old designs and samples brought in from the earlier system (built 17 Dec 2026)

Samples screen > **Import old designs** (authority All): a file with one row per sample, a template, and a check of every
row before anything is saved. Import only adds; a sample number already in the system is skipped.

| Row | What it becomes |
|---|---|
| Has a DESIGN NO | An **old design**: final approved, both pieces completed, marked **Old**. Needs only SAMPLE NO and BRAND; everything else may be blank |
| No DESIGN NO | A **sample still running**: it goes on with its work here, so it needs date, a designer, components, denim type, product type and a concept picture (25 Dec 2026: collection may be blank and set later; the designer need not be a current designer, and a name not in the user master is added as an inactive person). It comes in at the stage the file gives: APPROVAL (Full = final approval Yes, Partial = initial approval Yes, blank = none) and 1ST / 2ND PIECE DONE |

- **Numbers are kept as typed**, letters and dashes included (a design number is text since this change). A new design number given by the system is still a plain number.
- **BRAND** is the name of a series in Masters > Numbering; the sample is tied to that series without using up a number of it.
- **New names are added to their master first**: component, product type, collection (Nihal's rule); a designer who is not in the user master is added as an inactive person with no sign-in. The check lists what each row would add.
- **Pictures**: four optional links (concept, 1st sample, 2nd sample, photoshoot), copied into the app like the Mumbai samples; the usual order decides which one shows. An old design may have only a photoshoot picture, or none. A row whose picture cannot be fetched is not imported.
- **An old design stays off every waiting list** (Images, Fabrics, Accessories, Newly approved, Pending drawing). It is added to the wishlist from **Wishlist > Old designs**; from then on it is a design like any other.
- **Changing an old design** (authority All) does not ask for what it never had; components can be picked when it is taken up.
- **Taken numbers are skipped**: a new sample number or design number that is already used (by an imported one) is passed over for the next free one.
- Not brought in: old fabric and accessory lists, process history, POs and lots.

### 2.1y Pre-approved samples (built 19 Dec 2026)

For a design that is already approved and does not need the making and approving steps
(the same idea as "Pre-approved sample" in the earlier app).

- **Where:** a "Pre-approved sample" tick at the top of the New sample form. Only a person with
  authority All sees it, and only on a new sample (not when editing).
- **What it asks for:** everything a new sample needs (series, date, designer, components, denim
  type, product type, collection, concept image), plus the **design number**, filled in with the
  next free number and changeable (same rules as 2.1c).
- **What is saved, in one step:** the sample with its usual next sample number; both pieces
  completed; final approval Yes in the name of the person creating it, with the remark
  "Pre-approved at creation" (also in the approval history); the design number; a Pre-approved mark.
- **What it skips:** sending to processes, completing pieces, initial and final approval, and the
  Design no step. It is not listed in the Images tab as waiting for pictures (pictures can still
  be added inside the sample).
- **What works as for any approved sample:** fabric and accessory lists (it is listed in those
  tabs), remarks, wishlist, CAD, material lists, PO, receiving.
- **Seen as:** a Pre-approved badge beside the sample number, and a PRE-APPROVED column
  (Pre-approved / Usual steps) in the list and in the Google Sheet copy (Yes / No).
- Different from an old design (2.1x): an old design comes in from a file with its own old
  numbers and stays off the fabric and accessory tabs; a pre-approved sample is a new sample here.

### 2.1a Fabric list of a sample (built)

Every sample has its own fabric list: any number of fabric lines, entered on the New sample
form or later. Nothing here is needed to create a sample.

| Field | Rule |
|---|---|
| FABRIC NAME | Picked from the Fabrics list (the names used before). A name that is not in the list can be typed and is added to the list when the line is saved. The only field a line must have |
| FOR COMPONENTS | Optional. One or more, only from the components chosen on that sample. A component taken off the sample is taken off its fabric lines |
| VENDOR CODE | Optional. Picked from the Fabric vendors master. Samples always show the vendor's code, never the name |
| RATE | Optional. A number, 0 or more, up to 2 decimals |
| PRIMARY OR SECONDARY | Optional (from 29 Dec 2026). A line marked Primary is offered as a suggestion on the primary fabric list of the design's wishlist items, one marked Secondary on the secondary fabric list (see 2.6a) |

After creation the list is changed from the Fabrics tab of the Samples screen or from the
opened sample, by the same people who update the sample's images: its designer, or a person
with department authority over Sample. On a closed sample the fabric list cannot be changed.
The same list for accessories comes next (see FUTURE).

**Fabric status** of a sample, worked out from its fabric lines:

| Status | When |
|---|---|
| Pending | The sample has no fabric line |
| Incomplete | It has fabric, but at least one of its components is not on any fabric line |
| Completed | Every component of the sample is on a fabric line |

The status shows in the Fabrics tab, in All samples and on the opened sample.

### 2.1b Accessory list of a sample (built)

Every sample also has its own accessory list, the draft made during sampling. Any number of
lines, entered on the New sample form or later. Nothing here is needed to create a sample.

| Field | Rule |
|---|---|
| ACCESSORY NAME | Picked from the Accessories list (the names used before), or typed new and added to the list when the line is saved. The only field a line must have |
| QTY TYPE | Optional: Quantity, Length or Dimension |
| QTY | Depends on the qty type. Quantity: a whole number of pieces (pcs). Length: a number in inches. Dimension: length x breadth, two numbers in inches. A qty needs its qty type first |
| VENDOR CODE | Optional. Picked from the Accessory vendors master (its own list, separate from fabric vendors). Samples show the vendor's code, never the name |
| RATE | Optional. A number, 0 or more, up to 2 decimals |
| REMARKS | Optional text, up to 500 characters |
| PRIMARY OR SECONDARY | Optional (from 29 Dec 2026), as for fabric: the marked accessories are suggested on the primary or the secondary accessory list |

Changed after creation from the Accessories tab or the opened sample, by the same people as
the fabric list; not on a closed sample. **Accessory status:** Pending while the sample has
no accessory line, Added once it has one. Unlike fabric, an accessory line is not tied to
components.

### 2.1c Design number (built)

A sample approved for production (final approval Yes) is given a design number. From then on
production refers to the design number (and lot number), and the sample number much less.

- One plain running series for all samples: no prefix. Its starting number is set once in
  Masters, under Numbering, by a person with authority All, and is locked after the first
  design number is given.
- The Design no tab of the Samples screen lists the samples with final approval Yes and no
  design number yet. Clicking Assign design number opens a small box with the **next free number
  filled in as a suggestion**. It can be left, or another number typed (19 Dec 2026).
- A typed number: letters, numbers, spaces, dashes, dots and slashes, at most 40 characters, and
  not in use by any other design (capital and small letters count as the same). A typed number
  does not move the running series; when the series later reaches a number that is taken, it
  passes over it.
- **In bulk (from 30 Dec 2026):** a person with authority All can give design numbers to many samples at once from **Assign in bulk** on the Design no tab, to any sample without one that is not rejected, also before its final approval. The design number is typed straight into each row, and only the rows with a number typed are saved; all are saved together or none.
- A sample gets one design number, and it cannot be changed or taken back.
- Who: the same people who update the sample's images.
- Once a sample has a design number, its final approval can no longer be changed from Yes.

### 2.2 After creation: pieces, process log, stage images, approval (built)

These run side by side after a sample is created. None waits for another.

**Two physical pieces.** Every sample has a 1st sample piece and a 2nd sample piece, tracked
separately. The two are independent: the 2nd can start before the 1st is completed.

| Status of a piece | Meaning |
|---|---|
| Pending | In-house and not yet completed |
| At vendor | Sent out to at least one process and not yet received back |
| Completed | Marked completed. Nothing more can be sent for it |

**Process log.** One entry each time a piece is sent out: PIECE, PROCESS, VENDOR, SENT DATE,
and later RECD DATE. A piece can be in several processes at once. Process and vendor come from
their masters, and every entry has a vendor. The received date is entered later on the same
entry; it cannot be before the sent date, and no date can be in the future.

**Stage images.** Four per sample, in rising priority: concept (from creation), 1st sample,
2nd sample, photoshoot. The picture shown for a sample everywhere is the highest one that
exists. Uploading a stage image again replaces the earlier one.

**Approval.** For the sample as a whole, not for a piece, and with no precondition.

| Approval | Choices | Remarks | How many times |
|---|---|---|---|
| Initial approval | Yes, No, Maybe | Optional | Again and again while the latest one is Maybe |
| Final approval | Yes, No | Optional | Once |

- **Maybe means "changes requested".** The sample goes back for changes and can be given an
  initial approval again. Every round is kept with its remarks, who and when, and the number
  of times changes were requested is shown on the sample and in the lists.
- **Yes settles the initial approval.** No further initial approval; the final approval is next.
- **No closes the sample.** One No is enough. See "A closed sample" below.
- **The final approval can be given directly** without an initial approval, at any time before
  the sample is closed. After a final approval, no initial approval can be added.
- Every approval given or changed is kept in a history.
- **A final approval can be changed back to initial (from 29 Dec 2026).** "Change to initial" beside the final approval, for the people who approve (department Management, authority All), at any time: also after the sample has a design number, wishlist items, CADs, material lists or POs. The final approval (Yes or No) is taken off; the sample shows as initial approval Yes with the final approval still to give, and is back on the Approval tab. A sample that was final approved directly gets its initial approval Yes in the name of the person changing it back. **Everything the sample has stays and work carries on:** it stays with the CAD team (it is marked sent to CAD when it has a design number, a wishlist item or a CAD), its lists and POs go on, and a sample already in the wishlist can still get repeats; a first wishlist entry and a new design number wait for the final approval again. An optional remark is kept with it in the history (action "taken back"). Not offered on an old design or a pre-approved sample.

**A closed sample.** A sample is closed when its latest initial approval is No. Then
everything stops: no further approval, nothing more can be sent to a process, no piece can be
marked completed, and no stage image can be added or replaced. This holds for everyone,
authority All included. One exception: a piece that is already at a vendor can still be
received back, so the record of where it is stays true. A closed sample is reopened only by a
person with authority All changing that No.

**Who can do what after creation.**

| Action | Who |
|---|---|
| Send and receive process entries | The sample's designer, or Department(s) authority that includes Sample |
| Upload stage images | Same as above |
| Add or change the fabric list | Same as above |
| Add or change the accessory list | Same as above |
| Give a sample its design number | Same as above, and only after the final approval is Yes |
| Add a sample to the wishlist (first entry or repeats) | The people who approve: department Management, and authority All |
| Correct a wishlist entry | Authority All |
| Make or change a CAD, set up a primary accessory list | Department CAD, and authority All |
| Fill the fabric, vendor and rate of CAD rows | The sample's designer, or department authority over Sample |
| Mark a piece completed | Department(s) authority that includes Sample, and only when the piece is not At vendor |
| Give initial or final approval | Anyone in department Management |
| Change an approval, correct a process entry, reopen a completed piece | Authority All only |
| Change a final approval back to initial | Anyone in department Management, and authority All |
| See every sample | Authority All, and everyone in department Management |

"Department(s) authority that includes Sample" means authority Department(s) with Sample among
the ticked departments. Authority All can do everything in this table.

**Names the system depends on** now also include the department "Management", and (from 29 Dec 2026) the designation "CAD master".

**Tabs on the Samples screen.** Each activity has its own tab, and a tab lists only what is
waiting for that activity. Each tab shows a count, and a row leaves its tab as soon as the
action is done.

| Tab | What it lists | Actions on a row | Who sees the tab |
|---|---|---|---|
| All samples | Every sample the person can see that is recent or ongoing (from 29 Dec 2026, see the note under this table) | Open, Edit (authority All) | Everyone |
| Process | One row per sample that still has a piece which is not completed, with the status of both pieces and what is out at which vendor. A closed sample is listed only while a piece is still at a vendor. Send asks which piece; Receive asks which one came back when more than one is out | Send, Receive | The sample's designer for their own samples; Sample department authority for all |
| Mark completed | One row per sample with a piece that is Pending (nothing out at a vendor, not completed) and may be completed now: the 2nd sample only after the 1st is completed. Shows the status of both pieces | Complete 1st, Complete 2nd (only for a Pending piece) | The sample's designer (own samples), or Sample department authority |
| Images | Samples still missing a 1st sample, 2nd sample or photoshoot image | Add (per missing image) | Same as Process |
| Fabrics | Every open sample the person looks after, one row per sample, with its fabric status, its fabrics, the components still without fabric and the vendor codes. The number on the tab counts samples that are not Completed | Add fabrics, Change fabrics | Same as Process |
| Accessories | Every open sample the person looks after, one row per sample, with its accessory status (Pending or Added), its accessories and the vendor codes. The number on the tab counts samples that are Pending | Add accessories, Change accessories | Same as Process |
| Approval | Samples with no final approval yet that are not closed | Initial approval (while it is not Yes), Final approval | Department Management |
| Design no | Samples with final approval Yes and no design number yet | Assign design number | Same as Process |

**Recent or ongoing (from 29 Dec 2026).** All samples, Completed, Running and Maybe list a sample only if it was
created in the last 4 months, or is still ongoing: not closed, and a piece is not completed, or the final approval is
not given, or it is approved and waits for its design number. A sample with no creation date counts as older. Typing
in Search looks through every sample, the older ones too, for everybody. A person with authority All has a "Show older
samples" tick that lists everything. The count on each tab is what is listed, and a line under the tabs says how many
older finished samples are not. The work tabs list what is waiting, as before.

**Signs on the bar (from 29 Dec 2026).** On these four lists the status, the two pieces, the two approvals, the fabric
status and the accessory status show as signs from Masters > Symbols, with the words on hover; an approval not given
is a dash. The Old and Pre-approved marks are not on the bar (their columns can be shown from Columns).

**Completing a piece (from 29 Dec 2026).** The box that confirms it also holds the picture of that piece (1st sample
picture for the 1st, 2nd sample picture for the 2nd): optional, added or replaced in the same step.

Sending and receiving share the Process tab, and the initial and final approval share the
Approval tab. Closed samples leave the Mark completed, Images and Approval tabs. A work tab lists only items the signed-in person may act on, and a tab the person can
never use is not shown to them. The chosen tab is kept in the page address, so a refresh or a
shared link opens the same tab. Opening a sample still shows its full picture and history.

### 2.2a Process remarks (built)

Instructions for production on a sample. They are like the normal remarks of a sample (typed
notes, voice notes and pictures, any number of each) but each remark is **tagged to the
departments and the processes that must follow it**. A remark needs a sample, at least one
department or process, and at least one note, voice note or picture.

- **Where.** The Process remarks screen under Sampling lists every remark (SL NO, SAMPLE NO,
  DESIGN NO, IMAGE, DEPARTMENTS, PROCESSES, REMARK, VOICE, PICTURES, ENTERED BY, TIMESTAMP)
  with Add, Edit and Delete. A sample also shows its own process remarks in a section of
  their own, with the same Add, Edit and Delete.
- **Who.** The people who work on the sample write, change and delete them (its designer, a
  person with department authority over Sample, authority All). Everyone who can see the
  sample can read them.
- Departments and processes come from their masters; only active ones are offered.

**Voice notes are at most 90 seconds**, wherever one is recorded (sample remarks, approval
remarks, process remarks). The recorder shows "Up to 90 seconds", counts "of 1:30" while
recording, and at 90 seconds stops by itself and keeps what was recorded. A person with
authority All has no limit. The limit is kept by the screen, not by the database.

### 2.3 Wishlist (built)

A sample approved for production (final approval Yes) goes to the wishlist: what it is to be
produced in. One sample can be in the wishlist many times.

| Field | Rule |
|---|---|
| WISHLIST ID | Automatic. The first entry of a sample is `SAMPLE NO-NEW`; every later one is a repeat: `SAMPLE NO-REPEAT-1`, `-2`, and so on |
| SIZE | Required. Picked from the Sizes and ratios master |
| RATIO | Only for a size that is made in ratios (22-38). Required there, starting at 1:1. Not asked for any other size |
| QTY | Required. A whole number of pieces, 1 or more. The screen also shows how many sets that is |
| CAD MASTER | From 29 Dec 2026. Required once at least one CAD master exists: an active person of department CAD with the designation CAD master. The pick-list shows each one's pending tasks (wishlist items given to them that have no drawing of their size and ratio yet). Authority All can change it later |

**Sizes and ratios master.** One row per allowed combination, with the pieces in one set:
22-38 in 1:1 (9 pieces), 1:2 (13) and 2:1 (14); 22-30 (5) and 32-38 (4) without a ratio. The
ratio is sets of 22-30 : sets of 32-38. New sizes and ratios are added here; a size is either
made in ratios or not.

**How a sample gets into the wishlist**
- *At approval:* when giving the final approval Yes, the approver may add one or more
  entries in the same step (the first NEW, the rest REPEAT-1, REPEAT-2...). Optional.
  Approval and entries are saved together, or not at all.
- *Newly approved:* a sample approved without entries waits in the Newly approved tab of the
  Wishlist screen until its first entry is added.
- *Add repeat:* the Add repeat tab lists samples already in the wishlist; any number of
  repeats can be added at one time.

**Who.** Entries are added by the people who approve samples: department Management (and
authority All). A person with authority All can correct the size, ratio or quantity of an
entry. Entries are never deleted. Once a sample is in the wishlist its final approval can no
longer be changed from Yes.

The Wishlist screen has three tabs: Wishlist (every entry), Newly approved, Add repeat.

**The Wishlist tab is bars (from 4 Dec 2026).** The bar of an item shows the design number
(the sample number until a design number exists), image, type, size, ratio, qty, whether the
sample has a CAD accessory list (Yes or No), and two signs for each of the four lists: Order
and Received. Order: everything ordered, partly ordered, list made and nothing ordered, list
not made, not applicable (list not required, or nothing on it to order). Received: all due,
partly received, all received, not applicable (nothing ordered). The sign and colour of each
meaning are kept in Masters > Symbols (authority All), purple to start (22 meanings from 29 Dec 2026: the nine of the
lists, and thirteen for the sample bar). Every sign has the
hover details of its list. The rest of the item is inside the bar.

### 2.4 CAD drawings (built)

A CAD is for one sample and one size (and ratio), and has one row per drawing. It is shown
and entered as a table like the CAD sheet. A sample can have many CADs; each is numbered
`SAMPLE NO-CAD-1`, `-2`, and so on.

Top line of the table: sample number, design number, size, ratio, number of drawings (the
count of rows), and the button for the primary accessory list.

| Column of a row | Rule | Filled by |
|---|---|---|
| PARTICULARS | Required. Picked from the names used before (CAD particulars master), or typed new | CAD department |
| FABRIC TYPE | Required. Primary or Secondary | CAD department |
| MSRMNT | Optional number, up to 2 decimals: the fabric length needed | CAD department |
| PAINA | Optional number: the fabric width in inches | CAD department |
| NO. OF PCS IN LAYER | Optional whole number | CAD department |
| NO OF PANELS | Optional whole number | CAD department |
| FABRIC | From the Fabrics list, or typed new | The people who look after the sample |
| VENDOR | Fabric vendor code | The people who look after the sample |
| RATE | Number, up to 2 decimals | The people who look after the sample |

- A CAD can be made only for a sample whose final approval is Yes.
- On the New CAD form several CAD tables can be entered at once for the same sample, and the
  rows can be copied from an existing CAD of that sample ("Copy as new CAD", "Copy rows from").
- **Wishlist items pick up their CADs by themselves (from 27 Nov 2026).** Every CAD of the
  same sample, size and ratio is a drawing of the wishlist item; all of them together when
  there are several. Nothing is assigned by hand: the Assign buttons and form are gone. The
  Pending drawing tab lists wishlist items that have no CAD of their sample, size and ratio.
  Making that CAD (from the row's New CAD, or anywhere) takes every such item off the list.
- **One drawing per fabric list.** Each drawing is a complete fabric list, so when a wishlist
  item has more than one CAD the primary fabric list has a "Drawing" dropdown and takes its
  rows from the chosen CAD only; the lists are never combined. Changing the drawing replaces
  the rows of the earlier one (rows added by hand stay). Once a row of the drawing is ordered
  or marked not required, the drawing cannot be changed. The secondary fabric list follows
  the drawing of the primary fabric list, with no dropdown of its own; if the primary list
  changes drawing later, the secondary list warns and offers to replace its rows. The chosen
  drawing is read from the rows of the list, nothing extra is stored; the screens keep this
  rule, the database does not check it. The drawing is named once on top of a fabric list
  (also when there is only one); each row shows only its PARTICULARS.
- **Approved samples not in the wishlist yet.** A sample with final approval Yes, no wishlist
  item and no CAD is also listed in Pending drawing ("Not in the wishlist yet"), with New CAD
  only; the size is chosen in the form. It leaves the list once its first CAD is made. A
  wishlist item added later shows as usual until a CAD of its size and ratio exists.
- **Used counter.** Each CAD shows "Used in material lists: N": the number of wishlist items
  whose fabric material list was made from its drawing rows (each item counted once). It is
  worked out on the screen from the material lists, nothing extra is stored.
- **Message box.** Creating a CAD shows a message box with the CAD number in large type and
  the wishlist items that now use it, like "Sample created". One shared component (`DoneBox`).
- **Keeping the size.** A CAD keeps its size and ratio once a material list was made from its
  rows; a wishlist item keeps its size and ratio once it has a material list. Until then both
  can be changed (the database enforces this).
- **Fabric pending** tab, for the people who look after the sample: CADs with a drawing row
  whose fabric, vendor or rate is still missing (from 27 Nov 2026; before, only a missing
  fabric counted). A CAD leaves it when every row has all three. Two views inside it: **All**,
  and **Partly filled** (some fabric details are entered, something is still missing). The
  WHAT IS MISSING column names each row and what it lacks.

**Who.** Department CAD (a fixed department name) and authority All make and change CADs,
assign them, and set up primary accessory lists. The fabric, vendor and rate of the rows are
filled by the people who can add images to the sample: its designer, or department authority
over Sample. The CAD department can see every sample, as Management can.

### 2.5 Primary accessory list (built)

One list per sample + size (+ ratio), shared by every wishlist item and CAD of that
combination. Set up by the CAD department, from the CAD table or the New CAD form.

| Field | Rule |
|---|---|
| ACCESSORY NAME | Required. From the Accessories list, or typed new |
| QTY TYPE | Required: Quantity, Length or Dimension |
| QTY | For one garment piece. Quantity: pieces. Length: number of pieces and inches each. Dimension: number of pieces, and length and breadth in inches |
| SIZES | The qty can differ by size. The single sizes of the range are shown as boxes; clicking a box ends a group there, and the next group starts after it. Groups follow one another and must reach the last size. An accessory that is the same for every size has one group |

The single sizes of each range (22-38 = 22, 24 ... 38) are kept in the Sizes and ratios master.
The sampling accessory list of a sample (2.1b) is separate and unchanged.

**Wishlist statuses so far:** CAD drawings, CAD accessory list (Added or Pending), and where
each of the four material lists stands (2.6).

### 2.6 Material lists of a wishlist item (built)

Every wishlist item has four lists of what must be bought for it. Screen: Material lists.

| List | How it is filled |
|---|---|
| Primary fabric | "Bring in from CADs" takes the drawing rows marked Primary of the CADs of the item's sample, size and ratio (fabric, Msrmnt, No. of pcs in layer, paina, vendor, rate). Rows with no fabric yet cannot be brought in. Lines can also be added by hand |
| Secondary fabric | The same, from the rows marked Secondary |
| Primary accessory | "Bring in primary accessory list" takes the list set up with the CADs for that sample + size + ratio (2.5). The person reviews it, changes it if needed, and adds vendor, rate and the Colour specific mark |
| Secondary accessory | Entered by hand, same fields as the primary one. The primary accessory list is shown on top, to look at only |

**Statuses of a list.** Pending until "Confirm list" is pressed. Updated once confirmed.
Ordered when every material on it has a PO or is marked Not required. A list with nothing on
it can be confirmed (nothing to order), and then counts as Ordered.

**Order of work (changed 29 Dec 2026).** Every list can be filled and confirmed at any time, so the
four pending tabs each list an item until that list is dealt with (ordered, received or not
required). Only the PO waits: a PO of the other three lists can be raised once at least one primary
fabric of the item is ordered (kept by the screens). The tab "All wishlist items" shows all four
statuses.

### 2.6a The Material lists screen is bars (from 29 Dec 2026)

Every wishlist item is a bar: image, design number (the sample number until there is one), type, size,
ratio, qty, number of drawings and one sign for each of the four lists. Clicking a sign still opens
that one list in a box, as before. Opening the bar shows, all closed at first (on a pending tab the
list of that tab starts open):

- **Fabric, from the drawings:** one fold per CAD of the item's sample, size and ratio. The drawing
  the fabric lists were made from is marked "In use for this item" and holds the **primary and the
  secondary fabric list**, to fill, change, save and confirm right there (add and remove rows, vendor,
  rate, Not required, raise POs). A list that was never saved starts as a draft of the rows of the
  drawing; nothing is saved until Save draft or Confirm list. Another drawing shows its table and
  "Use this drawing instead", until a row of the drawing in use is ordered or marked not required.
  With no drawing yet, or only rows added by hand, the two fabric lists show as folds of their own.
- **Accessories, one list each:** the primary and the secondary accessory list, the same way.
- **Copy from earlier:** an empty list offers "Copy from <wishlist id>": the same list of the latest
  earlier item of the design (one of the same size and ratio first; for another size the size groups
  are fitted). It comes in as a draft and can be changed before it is saved.
- **CAD accessory list from here:** on the primary accessory list the CAD team has "Set up the CAD
  accessory list" (or "Change"), which opens the list of 2.5 without going to the CAD screen.
- **Suggested by the designer (chips):** on top of each list, the fabrics or accessories the designer marked for that
  kind on the sample (Primary on the primary lists, Secondary on the secondary ones), as chips with the vendor code. A
  click adds one as a new line with the designer's vendor and rate; a second click takes the unsaved line off.
- **Fill fabric:** every drawing, also one not in use, has a Fill fabric button on its line for the people who look
  after the sample; it opens the box of the CAD screen where fabric, vendor and rate of each row are filled.
- **Not required stays visible:** a material marked not required stays on its list in its place,
  greyed out and struck through, with its reason; it cannot be changed (authority All can undo it).
  It is kept in view for the day stock is added, to pick from. Stock itself is not built.

Code: `pages/MaterialPanel.jsx` draws the inside of a bar; the list itself is the same component in
a box or inline (`MaterialListDialog` with `inline`), so there is one list editor, not two.

**Changing a list.** A material can be changed or removed, also after the list is confirmed,
until it is on a raised PO or marked Not required. From then on it is locked.

**Not required.** Per material, after the list is confirmed. Reason: Already in-house, or
Not required at all; optional remark. Only authority All can take the mark off again.

**How much to order.**
- Fabric, in metres: (Msrmnt / No. of pcs in layer + by-product cloth per garment) x wishlist
  quantity, plus the fabric tolerance %, then rounded up to the next 10. The by-product cloth
  is 0 when the row has none; with 0.1 mtr a garment, (8 / 16 + 0.1) x 900 = 540; with 5% = 567;
  ordered 570. Example: 9 / 18 x 900 = 450; with 5% = 472.5;
  ordered 480. The tolerance is one percentage, set in Masters > Numbering by authority All;
  a change applies to POs raised after it.
- Accessories: the wishlist quantity is split by size using "Pcs of each size" from the
  Sizes and ratios master (900 pcs at 22-38 1:1 = 100 of each size; 1300 at 1:2 = 100 each
  of 22-30 and 200 each of 32-38). Each size group of the accessory is then multiplied out.
  Quantity: total pieces. Dimension: pieces of each length x breadth. Length: pieces of each
  length, or the whole length in inches, as the person chooses on the PO.

**Who.** The people who can add images to the sample (its designer, or department authority
over Sample; authority All) fill and confirm the lists, mark Not required and raise POs.
Everyone who can see the sample can look.

### 2.7 Purchase orders (built)

Screen: Purchase orders (tabs: Purchase orders, PO lines). A PO is raised from a confirmed
material list.

- One PO = one wishlist item + one vendor. It carries every fabric (or every accessory) of
  that wishlist item that is confirmed, still to order, and has that vendor. Fabric and
  accessory POs are separate, as their vendors are separate masters.
- PO number: automatic, `PO-` and the next number. The starting number is set once in
  Masters > Numbering and is locked after the first PO. A cancelled PO keeps its number.
- Quantity and rate come filled in from the list and can be changed before raising.

| Field of a line | Rule |
|---|---|
| FABRIC NAME / ACCESSORY NAME, TYPE | From the list. Type is Primary or Secondary |
| DIMENSION | Accessories only. Each length, or length x breadth, is its own line |
| COLOURS NAME | Several, from the Colours master or typed new. Required for fabric, and for an accessory marked Colour specific. An accessory that is not colour specific has no colours |
| NO. OF COLOURS | The count of colours picked |
| QTY | The qty of one colour: one number is taken for every colour (100 with 3 colours = 300). Or one number per colour joined with +, like 100+200+300; the count must equal the number of colours. **Until a qty is typed**, the form divides what the line needs equally between the colours as they are picked, each share rounded up to the next 5 (700 mtr in 3 colours = 235 each, 705 in all), and says so under the line. Once a qty is typed it is kept as typed. A saved PO opens with the qty it was raised with |
| TOTAL QTY, AMOUNT | Worked out. Fabric in metres, accessories in pieces or inches |
| RATE | Required |
| PROMISE DAYS, PROMISED DATE OF DELIVERY | Promised date = order date + promise days. Per line; what is typed on the first line fills the lines that have none of their own |
| FOLDS, PAINA | Fabric only. Paina starts from the CAD row |

The photo of the cloth is left out for now, to be added later.

**Open order.** A free PO for anything: any vendor, any fabric or accessory (typed new if
needed), remarks, and an optional link to a wishlist item or a sample. Raised by the people
who look after samples, or the designer of any sample.

**Raise all POs (from 29 Dec 2026).** When what is left to order on one list is with more than one
vendor, the list has "Raise all POs (N vendors)" beside the button of each vendor. The next screen has
the design, the wishlist item and the **wishlist quantity** on top, which can be changed (every section
is worked out again; it is saved on the wishlist item once, when the POs are raised) and the order
date; below, **one section per vendor** with its materials, colours, qty, rate, promise days and its
own remarks. "Remove, raise later" takes a section off (it can be put back); its materials stay
pending. Every section is checked before anything is raised; then one PO per section is raised, one
after the other. The confirmation lists every PO with **its own WhatsApp message**, Copy, and Send on
WhatsApp when that vendor has a number. If a later PO is refused, the ones already raised stay raised
and are shown, and the refusal is said. A PO is still never primary and secondary together, so the
button works within one list.

**Live figures (from 30 Dec 2026).** A PO from a list shows, live: on top the lot qty, the pieces
this PO covers (what its ticked line that covers the fewest allows, with the material that holds it
back when it is less than the lot) and the amount; on each line what the lot needs, the pieces the
ordered qty covers, and how much it is extra or short of what is needed. On Raise all POs the top also
says what all POs together cover. Pieces covered are worked out on what one garment needs, without
the tolerance; Needed includes the tolerance, so ordering exactly what is needed covers a little more
than the lot.

**A PO from a list takes the confirmed list as it is (from 29 Dec 2026).** The Edit button on a row,
which opened the list from the PO, is gone: the list is finalised on Material lists. On the PO a row
can be unticked, its qty changed and marked Not required (View still shows its details); colours,
rate, promise days, folds and paina are filled as before.

**After raising.** Only authority All can change or cancel a PO. Cancelling asks for a
reason; the materials of a cancelled PO can be ordered again. Every PO can be downloaded
as a PDF.

**Receiving of materials** against POs is in 2.8.

### 2.8 Receiving, lot numbers and follow-ups (built)

Screens: Fabric receiving and Accessory receiving (separate, one per kind). Tabs on each:
Pending, Late, Partly received, Received, All lots. Opening a PO shows its items colour by
colour, its receipts and its follow-ups.

**Who.** Department "Fabric store" receives fabric POs, department "Accessory store" receives
accessory POs (both fixed department names); authority All can do both. The store
departments can see every sample, as Management and CAD do.

**A receipt.** For one PO; a PO can have many (it can come in parts).

| Field | Rule |
|---|---|
| RECEIVED DATE | Required. Not in the future, not before the order date |
| BILL NUMBER, BILL DATE | Required |
| PHOTO | Optional |
| QUANTITY | For each colour of each item; fill only what came now. An item with no colours has one row |
| LOT NUMBER SERIES | Asked only when an item is received for the first time |
| ITEM RECEIVED | At the first receipt of an item its name can be changed to what actually came (from the Fabrics or Accessories list, or typed new). The PO keeps the ordered name; the lot shows both |

**Lot numbers.** Every PO item gets one number at its first receipt, from the lot series
the person picks, and keeps it however many parts it comes in. Each colour gets a letter in
the order the colours are written on the PO: FB-1234-A, FB-1234-B. An item with no colours
is -A. Lot series are kept in Masters > Numbering, separately for fabric and accessories:
series name, prefix, starting number; prefix and starting number lock once used.

**When something is complete.**
- Receiving allowance: one percentage in Masters > Numbering, 10% to start.
- A colour is Received once what has come is at least the ordered quantity less the
  allowance (91 of 100 at 10%). An item is Received when all its colours are.
- More than ordered is accepted. More than the allowance over is flagged Excess.
- "Mark complete" closes an item that is partly received and will not get more: Short
  received. Nothing more can then be received against it; authority All can open it again.
- A PO is Pending (nothing came), Partly received, or Received (every item received or
  closed short).

**Follow-ups (changed 2 Jan 2027).** A note of a talk with the vendor: date, what the vendor
said, a new promised date when given, and a date to **follow up again on** when set. Added by
**everyone who can see the PO**, while it is not fully received; notes are only added, never
changed; authority All can remove a wrong one. The promised date of a PO is the one from the
latest follow-up that gave one, otherwise the latest promised date on the PO. A PO is Late when
today is past it and the PO is not fully received. The same follow-ups exist for a **sample
piece that is out at a process vendor** (from the Process tab of Samples, the Process log and
the Follow-ups screen), until the piece is received back.

**Follow-ups screen** (menu Sampling > Follow-ups). Two tabs: Purchase orders (every raised PO
not fully received, fabric and accessory) and Samples at vendors (every piece not received
back). Column DUE says when to call: Overdue by N days, Today, No follow-up yet, No date set,
or On D-M-YY; it comes from the "follow up again on" date of the newest note. The list opens
with overdue on top, then today. A line leaves the list by itself when the PO is fully
received or the piece comes back; its notes stay. Shared pieces: `src/lib/followups.js`,
`FollowupBox` in `src/pages/FollowupParts.jsx` (one box for both kinds).

**After receiving.** A PO with a receipt can no longer be changed or cancelled. Only
authority All can remove a wrong receipt (its quantities stop counting; lot numbers given
stay). The wishlist and Material lists show a list as Received once everything ordered on
it has come or was closed short. Purchase orders shows the receiving status of each PO and
opens the same receiving and follow-ups view.


## 3. How it is built

| Part | Choice | Why |
|---|---|---|
| Screens | React (Vite), plain JavaScript | Built once, stays the same if the backend ever changes |
| Database and sign-in | Supabase | The system is too elaborate for Google Sheets: linked records, roles, many users at once |
| Version history | Git, stored on GitHub | Every change is saved and can be undone |

## 4. Where everything lives

| Thing | Location |
|---|---|
| Project folder | `C:\Users\User\Desktop\NG WEBAPPS\SAMPLE TO PO FMS` |
| GitHub repository | `NG-MIS/sample-to-po-fms` (private) |
| Supabase project | "SAMPLE TO PO FMS", Mumbai region, `https://hcddljhrqfblulzjfoby.supabase.co` |
| Supabase organisation | Since 15 Dec 2026 the project sits in another organisation (id `asaehyohwrmpguibruss`), not owned by Nihal; he is a member of it. Before that: "NG-MIS's Org" |
| Connection settings | `.env.local` in the project folder (never uploaded to GitHub) |

Note: the organisation the project sits in (NG Production) is on a paid plan and is not Nihal's own
account: nothing that costs money (an extra database, a branch) is created there without his plain
yes. (Until 15 Dec 2026 the project was on the free plan of his own organisation.)

### Folder layout

| Folder | What lives there |
|---|---|
| `src/components` | Reusable building blocks used by every screen |
| `src/pages` | One file per screen |
| `src/lib` | Shared helpers, including the database connection |
| `supabase/migrations` | Every database structure change, in order |
| `supabase/functions` | Small programs that run on Supabase (so far only `fetch-picture`) |
| `docs` | This bible and the other project notes |

## 5. Standing rules for every screen

1. **Build once, use everywhere.** Every component is reusable. A screen never builds its own
   version of a table, form, popup or image viewer.
2. **Every list has search, sort and filter.** The filter works like Google Sheets: click a
   column heading, tick or untick values, combine filters across columns.
3. **Every image is clickable.** It opens in a popup with full screen, copy link and close.
4. **Esc closes any popup or form.** It asks "Discard changes?" only when there is unsaved
   work. With nothing to lose, it closes straight away.
5b. **Access is said plainly** (from 17 Dec 2026): a tab from a link that the person does not have, and an empty list that may be empty because of their access, each get one plain line. New screens with tabs pass `settled={!loading}` to `Tabs`.
5a. **A long list is drawn 200 rows at a time** (from 17 Dec 2026), with Show 200 more and Show all under it. Everything else (search, sort, filter, group, export, the row count) works on all rows.
5. **Every list has a column selector.** The person ticks which columns to show. The choice is
   remembered per table, in their own browser. Hiding a column also drops its filter and sort,
   and search only looks at the columns on screen.
6. **Everything works on a phone.** On a screen 720px wide or narrower: rows are shown as
   cards instead of a wide table, sort and filter are reached from one "Sort and filter"
   button, the menu becomes a drawer, popups and forms fill the whole screen, form fields
   stack one per row, and nothing scrolls sideways.
7. **Every list can be grouped by up to two levels.** The person picks a first-level column
   and, if wanted, a second-level column. Rows sit under group headings that show a count and
   fold when clicked. Grouping works together with search, sort, filter and the column
   selector, and is remembered per table in the person's own browser.
8a. **Back** (from 29 Dec 2026): every screen has a ← button beside its name, and Alt + B, to return to the previous screen.
8. **The side menu folds.** Each menu group (Sampling, Masters, and later ones) can be folded
   and opened; the choice is remembered in the person's own browser.
9. **Every list exports to PDF, Excel and CSV.** The export is exactly what is on screen:
   the shown columns, and the rows left after search and filters, in the order shown
   (including group order). Pictures and buttons are left out. Anyone who can see a list
   can export it.
10. **Every master has Import with a downloadable template.** The template is an Excel file
    with the right headings and a "How to fill" sheet. The person fills it, chooses the file
    (Excel or CSV), and sees every row checked before anything is saved. Import only ADDS
    rows: rows that already exist are skipped and reported, rows with a problem are left out
    with the reason shown, and nothing existing is ever changed. Only authority All can import.
11. **In every master, clicking a row opens Edit.** It works for people who may edit
    (authority All); for everyone else a row click does nothing. Pictures, buttons and group
    headings inside the row keep their own job. The Edit button stays as well.
12. **Every picture can be edited while uploading.** Choosing a picture opens the picture
    editor: rotate left or right, crop (drag the box or its corners, or pick a square), and
    compress (Best quality, Balanced, Smallest file), with the original and finished file
    size shown. The finished picture is saved as a JPG. Where several pictures are added at
    once (remarks), they are compressed automatically and each can be opened in the editor.
    A chosen picture may be up to 25 MB; the finished one must be 5 MB or less.
13. **Every picture view fits its space.** In the picture popup and in the picture editor,
    the picture is enlarged or reduced to fill the space available, with the whole picture
    visible and its shape kept. A small picture is never shown small in a large popup.
    Thumbnails in lists and forms also show the whole picture, with empty space at the sides
    when the picture is not square; nothing is trimmed.

### Look and feel

On every list the headings and the data are centred, and long text wraps onto more lines
instead of being cut or pushing the list wide.

Soft emerald theme in the family of the Lycra Tracker project: pale green background,
white glass-style panels with a faint green edge, deep green side menu, emerald accents,
rounded corners. All colours are set in one place at the top of `src/index.css`, so the
theme can be changed without touching any screen.

**The Google Sheet copy moves with the database (from 9 Dec 2026).** Every change to what the
database holds (a new field, a new list, a new screen with its own data, a renamed or removed
field) updates the Google Sheet copy in the same change: the tab views in the `sheet` schema,
and the script (`src/lib/sheetScript.js` and `docs/google-sheet-copy.gs`) whenever the script
itself has to change. The copy is checked after the change (the new column or tab comes back
from `sheet_export`). A change that leaves the copy behind is not finished. If the script
changed, Nihal is told to copy it again from Masters > Google Sheet copy.

**The look of every tab of the Google Sheet copy (from 9 Dec 2026).** Font Merriweather; text
size 10; every cell aligned middle across and middle down, with text wrap; the heading row bold
and italic in size 12. The script sets this on every tab at every refresh, new tabs included.
The first tab is **Index**: when the copy was last refreshed, and every tab by name with a link
that jumps to it and its number of rows (it replaces the tab first called "About this copy").

## 6. How we work

1. One step at a time. A step is discussed, agreed, built, checked, then the next begins.
2. Understanding is confirmed in plain words before anything is built.
3. Questions are asked one at a time.
4. Every change updates this bible and `PROGRESS.md` in the same save.
5. Every database structure change is saved as a dated file in `supabase/migrations`.

## 7. Database structure

Created by `supabase/migrations/20261123113937_masters_and_sign_in.sql`.

| Stored as | What it holds |
|---|---|
| `departments` | Department list: name, active or inactive |
| `designations` | Designation list: name, active or inactive |
| `roles` | Role list: name, active or inactive |
| `app_users` | The user master: name, email, phone, department, designation, authority, picture, sign-in on or off, active or inactive |
| `user_roles` | Which roles each person holds (a person can hold several) |
| `user_authority_departments` | Which departments a person works with when their authority is Department(s) |
| `avatars` (picture store) | Avatar pictures. Private: only signed-in people can view them |
| `sample_series` | Numbering master: series name, prefix, starting number, last number used, active or inactive |
| `sample_reference_options` | The Mumbai samples master (called References until 16 Dec 2026): name, picture, physical piece or concept, active or inactive |
| `sample_references` | Which Mumbai samples each sample has as references |
| `sample_sample_references` | Which earlier samples each sample has as references. Written only through `save_sample_with_materials` (its last input, `p_reference_sample_ids`; left out, they stay as they are). `sample_reference_choices()` gives every sample that can be picked: id, number, design number, current picture |
| `tags` | Tags list: name (kept without the # sign), active or inactive |
| `sample_tags` | Which tags each sample has |
| `fabric_vendors` | Fabric vendors master: vendor name, vendor code, active or inactive |
| `fabrics` | Fabrics list: the fabric names, active or inactive |
| `sample_fabrics` | The fabric lines of each sample: fabric, vendor, rate |
| `sample_fabric_components` | Which components each fabric line is for |
| `accessory_vendors` | Accessory vendors master: vendor name, vendor code, active or inactive |
| `accessories` | Accessories list: the accessory names, active or inactive. `is_primary` marks the ones in the primary accessory master, with `default_qty_type` as the unit their table starts with |
| `sample_accessories` | The accessory lines of each sample: accessory, qty type, qty, breadth, vendor, rate, remarks |
| `design_series` | The one design number series: starting number and last number given |
| `size_ratios` | Sizes and ratios master: size, ratio (empty for a size without ratios), pieces in a set, active or inactive |
| `wishlist_entries` | Wishlist: wishlist id, sample, repeat number (0 = NEW), size and ratio, quantity in pieces |
| `cad_particulars` | CAD particulars master: the names of drawing rows |
| `cads` | One row per CAD: CAD number, sample, size and ratio |
| `cad_rows` | The drawing rows of each CAD, with their fabric, vendor and rate |
| `cad_wishlist` | No longer used (27 Nov 2026): a wishlist item uses every CAD of its sample, size and ratio. Kept with its old rows, to be removed later |
| `primary_accessory_lines` | The lines of each primary accessory list (sample + size and ratio), with their size groups. `details_filled` = false while the details of an accessory are still to be filled (no groups yet) |
| `samples` | One row per sample: sample number, creation date, designer, concept image |
| `sample_remarks` | Remarks of a sample: typed notes, voice notes, pictures |
| `components` | Components master: name, active or inactive |
| `sample_components` | Which components each sample has |
| `product_types` | Product types master (started with CAPRI SET, PLAZZO SET, FULL PANT SET, HOT PANT SET, SKIRT TOP, FROCK, KURTI SET) |
| `collections` | Collections master (started with EID 2027, SUMMER 2027) |

Denim type, product type and collection are stored on the sample itself. They are empty on
samples created before 24 Nov 2026 and required on every sample saved from then on.
| `samples` (file store) | Concept images, reference pictures, remark pictures and voice notes. Private: a file can be viewed only by people who can see its sample; reference pictures can be viewed by every signed-in person |

Step 2 was created by `supabase/migrations/20261123130147_numbering_references_samples.sql`.
Components were added by `supabase/migrations/20261124071841_sample_components.sql`,
category details by `supabase/migrations/20261124073301_sample_category_details.sql`, and
step 3 by `supabase/migrations/20261124082250_sample_processes_images_approvals.sql`, and the
revised approval rules by
`supabase/migrations/20261124103219_initial_approval_rounds_and_closed_samples.sql`.

| Stored as (step 3) | What it holds |
|---|---|
| `processes`, `vendors` | The two new masters |
| `sample_process_entries` | Process log: piece, process, vendor, sent date, received date, who and when |
| `sample_piece_completions` | A row means that piece is completed: who and when |
| `sample_stage_images` | The 1st sample, 2nd sample and photoshoot image of each sample |
| `sample_approvals` | Every initial approval round of each sample, and its final approval |
| `sample_approval_history` | Every approval ever given or changed |
| `process_remarks`, `process_remark_items` | Process remarks of a sample: the departments and processes each is tagged to, and its typed notes, voice notes and pictures. Written only through `save_process_remark` and `delete_process_remark` |

| `material_lists`, `material_items` | The four material lists of every wishlist item and what is on them, with the Not required mark |
| `purchase_orders`, `po_lines` | Every PO and its lines; `purchase_settings` holds the PO number series and the fabric tolerance; `colours` is the Colours master |

| `po_receipts`, `po_receipt_items` | Every receipt against a PO and the quantity of each colour; the lot number and received item are kept on the PO line |
| `po_followups` | Follow-ups with the vendor |
| `sample_process_followups` | Follow-ups with the process vendor while a sample piece is out |
| `lot_series` | The lot number series for fabric and accessories |

Receiving is written only through `save_po_receipt`, `delete_po_receipt`, `complete_po_line` and `add_po_followup`. Follow-ups: `add_po_followup`, `delete_po_followup`, `add_process_followup`, `delete_process_followup`.

Material lists and POs are written only through `save_material_list`,
`mark_material_not_required`, `save_purchase_order` and `cancel_purchase_order`.

Like samples, all of these are written only through database routines that check who is
asking: `send_sample_process`, `receive_sample_process`, `correct_sample_process`,
`complete_sample_piece`, `reopen_sample_piece`, `set_sample_stage_image`, `set_sample_approval`.
Samples are created and changed only through one database routine (`save_sample`), which
checks who is asking and gives out the sample number. Screens cannot write to samples directly.

Every row in the four lists records SL NO, TIMESTAMP and ENTERED BY automatically. The database
fills these itself, so a screen cannot fake them.

Rules the database enforces, whatever the screens do:

- Names in the three small lists are unique, ignoring capitals and spaces.
- Nothing in the masters can be deleted. Items and people are switched inactive instead.
- A person's email cannot be changed once they have set up sign-in.
- Sign-in on needs an email. Authority Department(s) needs at least one department.
- There must always be at least one active person with authority All who can sign in.

## 8. Screens

All the masters below are tabs of one screen, Masters, sorted alphabetically. The menu has one
Masters link.

| Screen | What it does | Status |
|---|---|---|
| Sign-in | Sign in, first-time set-up, forgot password, choose new password | Built |
| User master | List, add and edit people, with avatar upload | Built |
| Departments | List, add and edit | Built |
| Designations | List, add and edit | Built |
| Roles | List, add and edit | Built |
| Numbering | List, add and edit series (series name, prefix and starting number). Also shows the design number series, where authority All sets its starting number, Purchase orders (the starting PO number, the fabric tolerance % and the receiving allowance %), and the lot number series for fabric and accessories | Built |
| Mumbai samples | Called References until 16 Dec 2026. List, add and edit, each with its picture (required when added by hand; an imported one gets its picture afterwards) and Physical piece or Concept only. Its address is still `/references` | Built |
| Tags | List, add and edit. Shown with a # in front | Built |
| Fabrics | List, add and edit the fabric names | Built |
| Fabric vendors | List, add and edit: vendor name and vendor code (each code used once) | Built |
| Accessories | List, add and edit the accessory names | Built |
| Primary accessories | The primary accessory master: name, default unit (Quantity, Length or Dimension), active. Add, edit, import. Kept in the accessories list, marked primary: adding a name that is already an accessory marks that one; unticking "Primary accessory" takes it out of this master only | Built |
| Accessory vendors | List, add and edit: vendor name and vendor code (each code used once) | Built |
| Sizes and ratios | List, add and edit the size and ratio combinations (pcs in a set, single sizes, pcs of each size), with import | Built |
| Wishlist | Tabs: Wishlist (all entries), Newly approved, Add repeat. Add to wishlist and Add repeat popups; Edit for authority All | Built |
| CAD drawings | Tabs: CAD drawings (each CAD as a table), Pending drawing, Fabric pending, All rows. New CAD, Copy as new CAD, Edit, Fill fabric, primary accessory list | Built |
| CAD particulars | List, add and edit the names of drawing rows | Built |
| Material lists | Tabs: one pending tab per list (primary fabric, primary accessory, secondary fabric, secondary accessory) and All wishlist items. Opens a list to fill, confirm, mark Not required and raise POs | Built |
| Purchase orders | Tabs: Purchase orders, PO lines. View a PO, PDF, Open order; Change and Cancel for authority All; receiving status and the receiving and follow-ups view | Built |
| Fabric receiving | Fabric POs. Tabs: Pending, Late, Partly received, Received, All lots. Receive material, follow-ups, mark complete | Built |
| Accessory receiving | The same for accessory POs | Built |
| Colours | List, add and edit the colour names used on POs | Built |
| Components | List, add, edit and import | Built |
| Product types | List, add, edit and import | Built |
| Collections | List, add, edit and import | Built |
| Samples | The All samples tab is a list of collapsible bars: a closed bar shows the picture, sample number and the important details and statuses; clicking it opens the sample right under it. An opened sample has seven collapsible sections (details, stage images, fabrics, accessories, pieces and process log, approval, remarks), all closed at first, each bar showing its summary. Search, sort, filter, group and export work on every detail; Columns chooses what the closed bar shows. New sample form; edit (authority All). The work tabs stay as tables and open a sample in a popup with the same sections | Built |
| Process remarks | Every process remark of every sample with its departments and processes; add, change and delete; clicking the sample number opens the sample | Built |
| Process log | Every process entry of every sample, in tabs All, Completed (received back) and Running (still at the vendor); clicking a row opens the sample | Built |
| Processes | List, add, edit and import | Built |
| Vendors | List, add, edit and import | Built |

The simple lists (departments, designations, roles, references, tags, fabrics, fabric vendors, accessories, accessory vendors, colours, components, product types, collections, processes, vendors) share one screen file (`SimpleListPage`). The starter page from the
set-up has been replaced by these screens.

## 9. Reusable building blocks

All in `src/components`. A screen never builds its own version of these.

| Block | What it does |
|---|---|
| `DataTable` | With `renderExpanded` it draws collapsible bars instead of a table (used by All samples). Otherwise: table with search box, click-to-sort headings, a Sheets-style filter on every column, a column selector, grouping by up to two levels, and export to PDF, Excel and CSV. Turns into cards on a phone |
| `Modal` | Popup box for forms. Handles Esc, click outside, and "Discard changes?" when there is unsaved work |
| `ConfirmDialog` | Yes/no question on top of everything (inside `Modal.jsx`) |
| `ImageViewer` | Picture popup: full screen, copy link, open in new tab, close |
| `ClickableImage` | Thumbnail that opens the picture popup. Shows initials when there is no picture |
| `ImageUpload` | Picture field for forms: choose, edit, preview, change, remove |
| `ImageEditor` | Picture editor shown on upload: rotate, crop, compress |
| `PickList` | Pick-list, single or multi-tick, with search. A choice can carry a small picture (`image: { bucket, path }`), shown once the list is short |
| `ImportButton` | Import for a master: template download, file check with a preview of every row, then import |
| `RemarksEditor`, `RemarksView` | Remarks in a form (text, voice, pictures, any number of each) and their read-only display |
| `VoiceRecorder`, `VoiceNote` | Record a voice note from the microphone; play one back |
| `Trail` | The trail of steps above the title of a `Modal` (its `trail` prop): where you are and the way back |
| `InfoTip` | The small "i" button that holds a line of help. Every instruction goes in one; nothing is written out on the screen |
| `HoverCard` | A small box of details shown while the mouse rests on something (or it has the keyboard focus); never takes a click |
| `PoMessageBox` | The WhatsApp message of a PO: read, copy, send to the vendor; also the confirmation after a PO is raised. The wording is in `lib/poMessage.js`. `PoMessagesBox` (same file) is the same for several POs raised together, one block per vendor |
| `Popover` | Floating panel under a button, used by pick-lists and column filters |
| `Field`, `Tick`, `Badge` | Labelled form row, tick box, coloured yes/no label |
| `Tabs` | A row of tabs, each with a count of what is waiting. On a phone, more than three tabs become one button that lists them on a tap |
| `EditButton` | The gear sign that opens an entry for editing; the only Edit sign in the app |
| `CameraButton` | "Take photo" beside a picture button, on a phone or tablet only; hands the photo to the same handler as the file box |
| `ScreenSearch` | Search box on top of the side menu that finds any screen, and each master, by name. Ctrl+K (Cmd+K on a Mac) jumps to it; arrow keys and Enter open a result |
| `Fold` | A section that opens and closes; its bar always shows the title, a short summary and an optional button |
| `Layout`, `PageHead` | Menu on the left with folding groups (a drawer on a phone), signed-in person on top, screen heading |

Shared helpers in `src/lib`: database connection, sign-in state, Esc handling, picture links
and upload, data loading, date and error wording.

## 10. People and access

### The user master

Headers: NAME, EMAIL, PHONE, DEPARTMENT, DESIGNATION, ROLES (several), AUTHORITY, PICTURE,
SIGN-IN (on or off), STATUS (active or inactive), plus SL NO, TIMESTAMP and ENTERED BY.

- A person with sign-in off is only a name in pick-lists. Sign-in can be switched on later
  without entering them again.
- A person who leaves is switched inactive, never deleted, so old records keep their name.

### Authority

| Authority | Whose records the person works with |
|---|---|
| Self | Only the records they entered or are assigned to |
| Department(s) | Everything belonging to one or more chosen departments |
| All | Everything in the system, and can add or change the masters |

Today authority decides one thing: only All can add or change the masters, everyone else
can view them. Self and Department(s) start to matter when sample records exist.

### Sign-in

- Sign-in is by email and password.
- First time: the person opens "First time here?" on the sign-in page, types the email that is
  in the user master, and chooses their own password. An email arrives with a link to confirm.
  Nobody else ever knows the password.
- An email that is not in the user master, or has sign-in off, is refused.
- The very first person to set up sign-in becomes the first user, with authority All.
- Forgot password: a reset link is emailed.
- The app runs at `http://localhost:3000` on a computer, because that is the address the email
  links come back to.

## 11. Change log

Newest first.

| Date | Change |
|---|---|
| 2 Jan 2027 | **Details blocks follow the modern layout on every screen.** The facts of an opened sample (Details), of an opened wishlist item, of Numbering, the Google Sheet copy status and the PO and receiving views are now the same strip of cells as in the popups: small capital label, bold value, thin lines between, "Not set" light. One rule in `src/index.css` (`.details` without `.details--stacked`), no screen file changed. |
| 2 Jan 2027 | **Vendor code is optional; vendor lists replaced; demo POs removed (at Nihal's word).** (1) The code of a fabric vendor and of an accessory vendor may be left blank (form, import, database). **Wherever a vendor is shown by its code, the full name is shown when there is no code** (`loadSampleData` fills `code` with the name and sets `has_code`; `vendorLabel` and the PO PDF show the name alone). Google Sheet copy: the VENDOR CODE column of seven tabs shows the name when there is no code; the Masters tab keeps the real code. No script re-copy. Migration `20270102100000_vendor_code_is_optional.sql`. (2) Live data: PO-501 and PO-502 (both demo, DEMO-700000-NEW, no receipts or follow-ups) deleted and the PO counter reset (next PO is PO-501). Fabric vendors: RKVK renamed RKVK FASHIONS PVT LTD and CHOICE renamed CHOICE ENTERPRISES PRIVATE LIMITED (so DEMO-700000 keeps its vendor), 13 more added: 15 in all. Accessory vendors: 11 added (there were none). All without code, with WhatsApp numbers from Nihal's files; codes will come later in the same files. |
| 2 Jan 2027 | **Several at once in one box; concept picture can be replaced.** (1) **Masters** (every master on the shared list screen: wash types, processes, vendors, components, product types, collections, fabrics, fabric vendors, accessories, accessory vendors, colours, CAD particulars, Mumbai samples, tags, departments, designations, roles): the Add box has **+ Add another** at the bottom. It folds the filled one into a numbered bar on top and opens a fresh form; a bar opens its entry again to change it, the cross takes it off; **Save all N** saves them together (all or none). An untouched form left open is not saved. Not on: Users, Sizes and ratios, Primary accessories, Symbols, Numbering (they have their own forms). (2) **New sample**: the same, with the whole sample form for each; the next form keeps the series, creation date and designer of the one before; **Create N samples** creates them one after another so the numbers follow the bars. If the database refuses one, the ones before it stay created and leave the box, and the refused one stays open with the reason. (3) **Concept picture**: authority All has Replace picture (and Take photo) on the concept picture of an opened sample (routine `set_sample_concept_image`, migration `20270102083000_concept_picture_can_be_replaced.sql`). Shared piece: `src/components/ManyBars.jsx`. No change to the Google Sheet copy. |
| 2 Jan 2027 | **Follow-ups for POs and for samples at vendors, with a Follow-ups screen (see 2.8).** PO follow-ups were already there; now (1) every follow-up can carry a date to **follow up again on**, (2) **everyone who can see the PO** can add one (before: store people and PO raisers), (3) authority All can remove a wrong one, (4) the same follow-ups exist for a **sample piece out at a process vendor**: Follow up button on the Process tab of Samples and in the Process log, with FOLLOW-UPS, LAST FOLLOW-UP and FOLLOW UP AGAIN ON columns, (5) a new **Follow-ups** screen lists what is open, due and overdue on top. Google Sheet copy: PO follow-ups tab gets FOLLOW UP AGAIN ON, new tab **Sample follow-ups**; the script is not changed (it writes whatever tabs the app gives), so no re-copy. Migration `20270102070000_followups_for_pos_and_samples_at_vendors.sql`. Not built yet, on purpose: quick-remark chips, one note for several POs of a vendor, WhatsApp reminder (in FUTURE). |
| 1-1-27 | **Samples, Process tab: two groups.** A new column PROCESS says "No process" (nothing at a vendor, to be sent) or "Running" (a piece is at a vendor, to be received). The list opens grouped by it, no process running first; search, sort and filter work across both groups. The person can still change the grouping (their own choice is remembered). `DataTable` has a new `defaultGroup` prop for lists that should open grouped. Vendors master filled from Nihal's file (25 vendors, place and processes); RKVK removed from process vendors (never used). |
| 1-1-27 | **Both pieces at once, vendors tied to processes, in-house or out-house.** Sending to a process: the Piece box is a tick list, so the 1st sample, the 2nd sample or both go in one save (one entry for each piece, saved together or not at all; routine `send_sample_pieces_to_process`). Vendors master: two new things on a vendor, **Processes** (tick one or more) and **In-house or out-house** (may be left unsaid). On sending or correcting, only the vendors tied to the chosen process are offered, with In-house / Out-house beside the name; a vendor with no process ticked is offered for every process. The database refuses a vendor that is tied to other processes only. First guess filled in for 9 vendors from their names (… WASH, … STICKER). Google Sheet: Masters tab shows a vendor's place and processes in its CODE column; no script re-copy. Migration `20270101100500_vendor_processes_and_both_pieces.sql`. |
| 1 Jan 2027 | **Sending to a wash: the first wash type can be several.** On Send to process and on Correct, the first Wash type box is a tick list: one or more wash types, kept in the order ticked (at least one for a wash). A new wash type can still be typed there, and names typed with commas are added separately. The second wash type is unchanged, and cannot be one of the first ones. Everywhere the wash is shown it reads like "ENZYME, RX, OD + DEEP": the first ones with commas, then + and the second. Database: a new list `wash_type_ids` on the process entry (the old single value stays as the first of them), `send_sample_to_process` and `correct_sample_entry` take the list. **Google Sheet copy:** the WASH TYPE column of the Process log tab shows the same text; same columns, so the script does not need copying again. Added by `supabase/migrations/20270101082500_several_first_wash_types.sql`. Code: `EntryDialog` in `pages/SampleDetail.jsx`, `washText` in `lib/sampleData.js` |
| 31 Dec 2026 | **Two standing rules: names in capitals, and names typed with commas are separate names.** (1) **Capitals.** Every master name is stored in capitals with single spaces, wherever it is typed (a master screen, a "new" entry inside a form, an import): fabrics, accessories, colours, tags, components, product types, collections, particulars, vendors and their codes, processes, wash types, Mumbai sample references, sizes and ratios, series names and prefixes, drawing names, and person names. The database does it (a rule named `a_caps` on each of these lists, and `tidy_name` for names typed inside forms and the colours written on a PO line), so no screen or import can get round it; the forms also show the capitals as soon as a name is typed. Not covered: remarks and other free text, emails, and the built-in names the app depends on (departments, the role Designer, the designation CAD master). (2) **Commas.** In a tick list where a new name can be added (tags on a sample, colours on a PO line, accessories on the CAD accessory list and on a material list), names typed with commas are added as separate names: "RED, BLUE, GREEN" adds three, leaving out any that are already there. A box that takes one name keeps what is typed as one name. (3) **Existing data brought in line, with Nihal's yes:** fabrics TEXTILE AND MAHARANI NET and WORLD CUP DENIM, tags COLLAR and MICKEY, person RAJNISH BHANSALI; the tag "embroideried, top" became the two tags EMBROIDERIED and TOP on the one sample that had it, and the combined tag was removed. **Rule for new work: a new list of names gets the `a_caps` rule; a tick list that adds names takes a list in `onCreate`.** **Google Sheet copy:** no change in its shape; the names in it follow. Added by `supabase/migrations/20261231122800_master_names_in_capitals.sql`. Code: `components/PickList.jsx`, `cleanName` in `lib/cad.js`, `cleanTagName` in `lib/format.js`, the sample fabric and accessory name helpers, and the handlers that add typed names |
| 31 Dec 2026 | **The inside of the list boxes follows the modern layout too.** Nihal pointed at the CAD accessory list box: only its frame had changed. Now: (1) **CAD accessory list (Primary accessory list of a sample and size), when empty:** "No primary accessory has been added yet. How do you want to start?" with cards: Tick the accessories of this design (the Most used chips and the tick list sit inside this wide card), Bring in from another size (when another size has a list), Add by hand, and No primary accessory (Not required). Once it has a line it shows the list as before. (2) **Rows of loose buttons with a sentence beside them** (Bring in…, Set up the CAD accessory list…, Bring in from another size) are drawn as one tidy bar in every box and inside the bars of Material lists. (3) **"Add one more line"** is one wide dashed button with a plus under the lines: Add accessory, Add fabric, Add another entry (wishlist), Add line (open order), on the CAD accessory list, the material lists, the designer's fabric and accessory lines (also on the New sample form). No field or rule changed. Code: `PrimaryAccessoryDialog` in `pages/CadParts.jsx`, `index.css` (`.start-*`, `.btn--add`), and the add buttons of `SampleFabrics`, `SampleAccessories`, `WishlistParts`, `PoParts`, `MaterialParts` |
| 31 Dec 2026 | **A modern look for every popup box, and ways to start an empty material list as cards.** Nihal found the list box cumbersome and approved a mock ("Material list box, modern layout"). (1) **Every popup box** (it is one shared component): rounder box, a clean heading with a round close button, the facts of the box (sample, size, qty, status…) as **one strip of cells** in place of a tall two-column block, and a tinted bar at the bottom with larger buttons; on a phone the bottom buttons share the width. This is styling only: no form lost or gained a field. (2) **An empty material list that can be filled** (all four lists, in a box and inside a bar) shows "Nothing is on this list yet. How do you want to start?" with **cards side by side**: Copy from an earlier item (names the item and its lines), Bring in from the drawing (fabric lists) or Bring in the CAD accessory list with Set up or Change the CAD accessory list (primary accessory list), and Add by hand. Each card says what it will do, or why it cannot yet. Once the list has a line the cards make way for the list and its usual buttons. Not changed: the lines of a list are still the table, not cards as in the mock. **Rule for new work: a popup gets its facts in a `dl.details` and its buttons in the Modal footer, and it has this look by itself.** No database change. Code: `index.css` (the block "The modern look of every popup box"), `MaterialListDialog` in `pages/MaterialParts.jsx` |
| 31 Dec 2026 | **Demo PO removed from the live data, at Nihal's word.** PO-501 (fabric, vendor RKVK, 28 Dec 2026, of wishlist item DEMO-700000-REPEAT-1, two primary fabric lines, no receipts or follow-ups) was a demonstration and was deleted with its two lines. It was the only PO, so the PO counter was set back: the next PO raised is PO-501 again. The sample DEMO-700000, its three drawings, both wishlist items and their material lists were kept; the two fabrics are to order again. No code or structure change |
| 31 Dec 2026 | **A drawing name is used once in a sample.** The app accepted two drawings of one sample with the same name (DEMO-700000 has two named CAD 1). Now a name that another drawing of the same sample has is refused, on the form and by the database; letter case and extra spaces do not make a name different, and two drawings typed in one go cannot share a name either. Drawings saved before this keep their names until they are changed. Database: `save_cad`. **Google Sheet copy:** no change. Added by `supabase/migrations/20261231112500_cad_name_once_per_sample.sql`. Code: `CadForm` in `pages/CadParts.jsx` |
| 30 Dec 2026 | **PO from a list: live figures shown clearly (see 2.7).** (1) A **strip on top** of the lines: Lot qty, **This PO covers N of LOT pcs** (green when the lot is covered, red with "X pcs less, held back by MATERIAL" when not; it is what the ticked line that covers the fewest pieces allows), ticked lines, and the total amount. (2) **On each line:** NEEDED in bold with "for LOT pcs" under it; under TOTAL QTY a label **Covers N pcs** (green or red against the lot) and **X mtr extra** (green) or **X mtr short** (red) against Needed; with several colours, the pieces of each colour ("N pcs each colour", or colour by colour when one qty per colour is written). The small "≈ N pcs" is gone. (3) **Raise all POs:** every vendor section has its own strip, and the top says what **all POs together** cover and which material and vendor hold it back. Everything follows the lot qty, the ticks and what is typed at once; nothing is saved by it. Not changed: open orders and changing a saved PO. No database change. Code: `PoForm` in `pages/PoParts.jsx`, `pages/PoBatch.jsx` |
| 30 Dec 2026 | **Mark completed tab: STAGE is one sign.** Nihal wanted one sign, not two: the STAGE column now shows a single sign from Masters > Symbols, as Nihal chose: a circle ◯ while both pieces are pending (1st pending) and a triangle ▲ when only the 2nd piece is pending (two new entries there, "Mark completed: both pieces pending (1st pending)" and "Mark completed: only the 2nd piece pending", so sign and colour can be changed). This replaces the number with the Pending sign of the entry below. Words on hover, and in search, grouping, filter and export, as before. **Google Sheet copy:** no change. Added by `supabase/migrations/20261230082000_stage_pending_symbols.sql`. Code: `CompleteTab` in `pages/SampleWorkTabs.jsx` |
| 30 Dec 2026 | **Mark completed tab: STAGE as a sign.** The STAGE column shows ① or ② with the Pending sign of Masters > Symbols in place of the words; "1st pending" or "2nd pending" is on hover, and search, grouping, filter and export still use the words. No new symbol in the master, no database change. Code: `CompleteTab` in `pages/SampleWorkTabs.jsx` |
| 30 Dec 2026 | **Rejected samples are off every work tab of Samples.** A rejected sample is one closed by an initial approval No **or one whose final approval is No**. Until now only the first kind left the work tabs; now neither is listed on Process, Mark completed, Images, Fabrics, Accessories, Approval or Design no. One thing stays: a rejected sample with a piece still out at a vendor is on the Process tab until that piece is received back, with Receive only. The All, Completed, Running and Maybe lists still show rejected samples, and inside an opened sample nothing changes. No database change. Code: `isRejected` in `lib/sampleData.js`, `lib/sampleTabs.js` |
| 30 Dec 2026 | **Mark completed tab: STAGE column.** Each sample on the Mark completed tab says **1st pending** or **2nd pending** in a new STAGE column, so the list can be grouped, filtered and sorted by the piece it waits for. No database change. Code: `CompleteTab` in `pages/SampleWorkTabs.jsx` |
| 30 Dec 2026 | **The designer can mark pieces completed.** The designer of a sample can now mark its 1st and 2nd piece completed (own samples only), as the people who look after the Sample department already could: the buttons on the opened sample and the Mark completed tab, which lists a designer's own samples. Opening a completed piece again stays with authority All. Database: `complete_sample_piece`. **Google Sheet copy:** no change. Added by `supabase/migrations/20261230075200_designer_can_mark_piece_completed.sql`. Code: `completeRows` in `lib/sampleTabs.js`, `pages/SampleDetail.jsx`, `pages/SamplesPage.jsx` |
| 30 Dec 2026 | **One short "saved" message everywhere; authority All in the designer list; four samples moved to Nihal.** (1) **Message strip:** every action that saves something now shows one small green strip on top of the screen, over any open box: what was done and to what, in a few words (3 to 5, at most 8 to 10), such as "LB-2001 sent to CAD.", "1st sample of LB-2001 completed, picture added.", "Fabrics of LB-2001 saved.", "PO-501 raised.". It goes by itself after 8 seconds, when the next message comes, or with its ✕. The green lines the screens had of their own are replaced by it, and the actions that said nothing now speak: approvals, change to initial, pieces completed or opened again, pictures, process send, receive and correct, designer's fabric and accessory lines, drawings and their fabric, CAD accessory lists, users, every master, numbering, symbols, the sheet copy key. The one longer message kept is the reminder after a primary fabric list is saved on another drawing. Imports keep their own summary. **Rule for new work: call `notify(words)` from `lib/notice.js` after every save; never add a green line to a screen.** (2) **Designer list:** besides the active Sample department designers, every active person with authority All can be chosen as designer (screen list and database rule `is_sample_designer`). (3) **Data correction at Nihal's word:** designer of the pre-approved samples LB-2497, LB-2498, LB-2499, LB-2500 changed from DEEPA MAZUMDER to NIHAL GUPTA. **Google Sheet copy:** no change, no script to copy again. Added by `supabase/migrations/20261230074500_authority_all_can_be_designer.sql`. Code: `lib/notice.js` and `components/Notice.jsx` (new, mounted in `main.jsx`), and the save of every box and screen |
| 30 Dec 2026 | **Bulk design numbers: no tick boxes, type straight into the row.** The Assign in bulk box no longer has tick boxes or a suggested run. Every sample in it has an empty design number box; the number is typed straight into the row, and **only the rows with a number typed are saved** (a row left empty stays as it is, also a filled row that a search hides is still saved). The next free number is still shown on top as a help. This replaces the ticking and the run of the entry below. No database change. Code: `pages/BulkDesignNumbers.jsx` |
| 30 Dec 2026 | **Design numbers in bulk (see 2.1c).** The Design no tab has **Assign in bulk** for a person with authority All. It lists every sample that has no design number and is not rejected (not closed by an initial approval No, final approval not No), **whatever its stage**: also a sample still running or with no approval yet. The samples ticked (one by one, or all, or all that a search finds) get the next free numbers in a run, in the order of their sample numbers, passing over numbers already used; any number can be typed over, and the run then passes over that one too. The list shows the number of every ticked sample before anything is saved; Assign asks once, says a design number cannot be changed or taken back, and saves them all together or none. A sample numbered this way stays at its own stage: its approval, pieces and pictures go on, and the wishlist still waits for the final approval. The one-by-one Assign design number (after the final approval, by the people who look after the sample) is unchanged. On the live data of the day: 232 samples could be numbered this way. Database: `assign_design_numbers_in_bulk(p_items)`, which gives each number through the same routine as a typed one. **Google Sheet copy:** no change (DESIGN NO is already on its tabs); the script does not need copying again. Added by `supabase/migrations/20261230070300_design_numbers_in_bulk.sql`. Code: `pages/BulkDesignNumbers.jsx` (new), `canGetDesignNumber` in `lib/sampleData.js`, `DesignTab` in `pages/SampleWorkTabs.jsx`, `pages/SamplesPage.jsx` |
| 29 Dec 2026 | **Fix: the Maybe remark strip on a computer was squeezed into one narrow column.** Seen by Nihal right after the change above. A bar borrows the columns of its list, and the new strip was not told to run across all of them, so it sat in the first column (the width of the open/close button) and grew very tall. Every part directly inside a bar now runs the full width. **Lesson:** the screen checks with stand-in data do not see layout; a new part of a bar must be looked at in a real browser. Code: `.bars > .bar > *` in `index.css`. No database change |
| 29 Dec 2026 | **Maybe tab on a computer: what was asked for shows under each bar.** The amber MAYBE REMARK strip that a phone already had (who gave the Maybe, when, and the remark in full, or a line saying no remark was written) now also shows under the head of every bar of the **Maybe tab** on a computer, without opening the sample. The other lists on a computer are unchanged; a phone shows it in every list as before. Shared table: `renderBarFoot` (a strip under the head of a bar). Code: `maybeBanner` in `pages/SamplesPage.jsx`, `components/DataTable.jsx`. No database change |
| 29 Dec 2026 | **Back to the previous screen, and screens that open at once.** (1) **Back:** a ← button beside the name of every screen, and the key **Alt + B**. It shows once the person has moved from one screen to another; the key is left alone while a box or form is open (Esc closes that first, so unsaved work is asked about). Changing a tab does not count as a screen. (2) **Why screens were slow:** since the upload of the history (1,222 samples) every screen read all the data afresh each time it opened, about 55 lists with the long ones in several parts, and the tabs showed 0 until it arrived. Now **what was read is kept while the app is open**: the first screen reads as before; every screen after it shows at once from what is already in hand and reads again in the background, so a change made by someone else appears a moment later. (3) **Tabs show … while a screen is still reading**, never a 0 that is not true. Signing out forgets what was kept. Standing rule for new screens: read the shared data with `useLoad(loader, key)` and pass `settled={!loading}` to `Tabs`. Not done, noted in FUTURE: each screen reading only what it needs. Code: `useLoad` and `forgetLoaded` in `lib/data.js`, `PageHead` in `components/Layout.jsx`, `components/Tabs.jsx`. No database change |
| 29 Dec 2026 | **CAD master on the wishlist; Primary or Secondary on the designer's lists; the designer's suggestions as chips on the material lists.** (1) **CAD master:** every new wishlist entry (at final approval, Newly approved, Old designs, Add repeat) is given to a CAD master, picked from the active people of department CAD with the designation **CAD master**; each name shows its pending tasks ("ASHA (3 pending)": the wishlist items given to that person that still have no drawing of their size and ratio). Required once at least one CAD master exists; the entries from before stay blank; authority All can change it in the Edit box of an entry. Shown as CAD MASTER inside a Wishlist bar and on CAD drawings > Pending drawing. "CAD master" was added to Designations as a fixed name (it cannot be renamed or switched inactive, like the department CAD). (2) **Primary or Secondary** on each line of a sample's fabric list and accessory list (the sampling draft): optional, shown as TYPE in the lists. (3) **Suggested by the designer:** each of the four material lists shows the designer's lines of its kind as chips, in the look of the chips of the CAD accessory list (name with the vendor code); a click adds the fabric or accessory as a new line with the designer's vendor and rate (for an accessory also its unit and qty), to change before saving; a second click takes the unsaved line off. A line with no mark is not suggested. The rows from the CAD drawing work as before. Database: `wishlist_entries.cad_master_id`, `sample_fabrics.level`, `sample_accessories.level`; `private.is_cad_master()`, `private.check_cad_master()`; `add_wishlist_entries`, `write_sample_fabrics`, `write_sample_accessories` changed in place; `correct_wishlist_entry` takes the CAD master as a fourth input. **Google Sheet copy:** one new column at the end of three tabs: CAD MASTER (Wishlist), TYPE (Sample fabrics), TYPE (Sample accessories); the script adds them by itself, so **it does not need copying again**. People added at Nihal's word as names with no sign-in, department CAD, designation CAD master: MOINUR MOLLA, JAHIRUL ISLAM. Added by `supabase/migrations/20261229124500_cad_master_and_line_levels.sql`. Code: `lib/sampleData.js` (`cadMasters`), `lib/wishlist.js`, `pages/WishlistParts.jsx`, `pages/WishlistPage.jsx`, `pages/CadPage.jsx`, `lib/sampleFabrics.js`, `lib/sampleAccessories.js`, `pages/SampleFabrics.jsx`, `pages/SampleAccessories.jsx`, `pages/MaterialParts.jsx` |
| 29 Dec 2026 | **Samples bar: the OLD DESIGN and PRE-APPROVED columns are off the bar for everybody.** They were hidden to start with, but stayed on the bar of a person whose saved choice of columns had them shown (Nihal saw them after the marks were removed). The two columns were given new keys, so every saved choice now starts with them hidden; Columns can still show them, and search, filter and export are unchanged. Code: `pages/SamplesPage.jsx`. No database change |
| 29 Dec 2026 | **Four more changes agreed with Nihal the same day.** (1) **Fill fabric from Material lists:** every drawing inside a Material lists bar, also one not in use, has a Fill fabric button for the people who look after the sample; it opens the same box as on the CAD screen (fabric, vendor, rate of each drawing row) and comes back to the bar. (2) **A picture while completing a piece:** the box that asks "Mark the 1st piece completed?" also holds the 1st sample picture (the 2nd sample picture for the 2nd piece), with Choose picture and Take photo. Optional; an existing picture is shown and can be replaced. The picture is saved first, then the piece is completed; in the opened sample and on the Mark completed tab (one shared `CompletePieceDialog`). (3) **The Samples lists are short:** All samples, Completed, Running and Maybe list a sample only if it was created in the last 4 months or is still ongoing (not closed, and a piece not completed, or no final approval yet, or approved and waiting for its design number). A sample with no creation date counts as older. **Search finds the older ones for everybody**; a "Show older samples" tick, for authority All only, lists everything. The tab counts are what is listed, and a line says how many are not. On the live data of today: 314 of 1,255 listed, 941 not. Nothing is removed or changed; the work tabs, the other screens, references and the sheet copy are not affected. This is the fixed rule only: the "working range" master is still not built. (4) **Signs on the sample bar:** status, 1st and 2nd piece, initial and final approval, fabric and accessory status show as signs from Masters > Symbols with the words on hover (search, filter and export still use the words); 13 new entries in the Symbols master, purple to start. The **Old and Pre-approved marks are off the bar**; both stay as columns that Columns can show, and inside the opened sample. Shared table: `quietRow` (a row left off the list until searched for). Database: 13 new rows in `status_symbols`, nothing else. **Google Sheet copy:** the Masters tab lists the new signs by itself at its next refresh; the script does not need copying again. Added by `supabase/migrations/20261229115900_sample_status_symbols.sql`. Code: `pages/MaterialPanel.jsx`, `pages/SampleDetail.jsx`, `pages/SamplesPage.jsx`, `components/DataTable.jsx` |
| 29 Dec 2026 | **Eight changes agreed together with Nihal: the final approval back to initial, and Material lists reworked.** (1) **Final approval back to initial** (see 2.2): the people who approve (Management, authority All) can take a final approval off at any time with "Change to initial" beside it; the sample shows as initial approval Yes with the final approval still to give and comes back on the Approval tab. Its design number, wishlist items, CADs, lists and POs stay and work carries on; a sample already in the wishlist can still get repeats. Not for old designs and pre-approved samples. (2) **Material lists is bars** (see 2.6a): a wishlist item is a bar; opened, it shows its drawings (each opening on its own, the one in use holding the primary and secondary fabric lists) and its two accessory lists, filled, changed and confirmed right there. A sign on the bar still opens that one list in a box. (3) **Raise all POs** (see 2.7): when a list has more than one vendor to order from, one screen with the design and a changeable wishlist qty on top and one section per vendor; a section can be removed to raise later; each section becomes its own PO, and the confirmation gives one WhatsApp message per vendor. (4) A material marked **Not required stays on its list, greyed out**. (5) An empty list can be **copied from the earlier item of the same design**, as a draft that can be changed before saving. (6) **Every list can be filled and confirmed at any time**: the four pending tabs list an item until that list is dealt with; only the PO of the other three lists still waits for a primary fabric. (7) The **CAD accessory list can be set up or changed from the primary accessory list** (CAD team). (8) **A PO from a list takes the confirmed list as it is**: the Edit button of a row is gone; the tick, the quantity and Not required stay. Database: `take_back_final_approval()`, the history action `taken_back`, `add_wishlist_entries` changed in place (one check). **Google Sheet copy:** no change, the Samples tab already shows the approval as it stands; the script does not need copying again. Added by `supabase/migrations/20261229112915_final_approval_back_to_initial.sql`. Code: `pages/MaterialPanel.jsx` and `pages/PoBatch.jsx` (new), `pages/MaterialsPage.jsx`, `pages/MaterialParts.jsx` (the list now also draws inline), `pages/PoParts.jsx` (a PO form can be one section of a batch), `components/PoMessageBox.jsx` (`PoMessagesBox`), `TakeBackDialog` in `pages/SampleDetail.jsx` |
| 28 Dec 2026 | **Samples screen: the sample number is shown as a number, and there is a SERIES column.** (1) In every list of the Samples screen (All samples, Completed, Running, Maybe, the work tabs, and the phone bar) a sample shows its number without the prefix of its series: LB-2466 shows as 2466. The number itself is unchanged; hovering shows it in full, and the opened sample, messages and every other screen still use the full number. A number that does not start with the prefix of its series is shown as it is (an imported SW-511 stays SW-511, so it never looks the same as old sample 511). Search finds a sample by the short or the full number; sort and export use the short one. (2) A SERIES column (the name of the series, for example LILLYBELL), hidden to start with, shown from Columns. (3) Shared table: a column may give `searchValue` (extra text to be found by), and a later-added column that starts hidden now stays hidden for people who had already saved their choice of columns (the saved choice now also remembers which columns existed; `newlyHidden` covers choices saved before this). Code: `shortSampleNo`, `short_no`, `series_name` in `lib/sampleData.js`; `pages/SamplesPage.jsx`, `pages/SampleWorkTabs.jsx`, `components/DataTable.jsx`. No database change |
| 26 Dec 2026 | **Phone view of a sample: a Maybe remark banner at the foot of the bar.** While a sample waits on a Maybe (latest initial approval Maybe, no final approval), its bar on a phone ends with a third, amber banner: MAYBE REMARK, who gave it and when, and the remark in full (line breaks kept, long words wrapped). A Maybe given without a remark says so. The banner goes when the approval is given again. It shows in every tab that uses the sample bar (All samples, Completed, Running, Maybe). Computer view unchanged: the remark is in the Approval section of the opened sample. Code: `phoneBar` in `pages/SamplesPage.jsx`, `.sp-banner--maybe`. No database change |
| 26 Dec 2026 | **Samples screen: a Maybe tab.** Beside All samples, Completed and Running there is now Maybe: the samples whose latest initial approval is Maybe (changes asked for) and that have no final approval yet. A sample leaves the tab when its initial approval is given again as Yes or No. Everyone who sees the Samples screen sees the tab, with the samples they are allowed to see. Same list as the other three tabs (search, sort and filter, columns, group, export, open a sample). Code: `byPieces.maybe` in `pages/SamplesPage.jsx`. No database change |
| 25 Dec 2026 | **Lists longer than 1,000 rows are now read in full.** After Nihal's upload of 1,222 old designs and samples the Samples screen showed 1,000. The database hands over at most 1,000 rows in one answer, and every screen asked once. So with 1,243 samples, 243 were missing from every screen, and the lists that hang off a sample (components 2,801, stage pictures 2,108, pieces 2,394, approvals 1,113) were cut too, which would have shown samples without components, pictures or approval. Nothing was missing in the database. The shared reader now asks for the total and reads a long list a part at a time, in an order that stays the same between parts; this covers every table the app reads and the two lists that come from database routines (reference choices, times used). The Google Sheet copy was not affected (it gets each tab as one answer). **Rule:** read lists only through `fetchRows` / `fetchRoutineRows` in `lib/data.js`, never with a bare select. The stand-in database of the screen checks now cuts at 1,000 like the real one. No database change |
| 25 Dec 2026 | **Import: the count on the button no longer grows while importing.** During Nihal's upload of 1,222 rows the button read "Importing 938 of 2160": the total was worked out as rows done plus rows ready, and the ready count is only refreshed at the end, so the total grew by one with every row. Only the wording was wrong; each row was imported once. The total is now fixed when the import starts. This is the shared import box, so it covers every master's import too. Code: `savingTotal` in `components/ImportButton.jsx`. No database change |
| 25 Dec 2026 | **Old designs import: a sample still running may have a designer who is not a current designer.** 109 of Nihal's running samples are by people who have left or are not designers. The name is now accepted as typed: a person already in the user master is used as is (active or not), and a new name is added as an inactive person with no sign-in, as for old designs. A designer name is still needed on these rows. Such a sample can be worked on by people with authority All or authority over department Sample, since its designer cannot sign in. Database: `import_old_sample()` changed in place (one check). Google Sheet copy: no change. Added by `supabase/migrations/20261225094729_import_running_sample_any_designer.sql`. Code: `pages/OldDesignImport.jsx` |
| 25 Dec 2026 | **Old designs import: a sample still running may come in without a collection.** Nihal's history has 233 samples without a design number and with no collection recorded. COLLECTION is no longer asked for on those rows; it stays blank and is set later by editing the sample (the edit form asks for it then). Denim type, product type, date, an active designer, components and the concept picture are still needed. Database: `import_old_sample()` changed in place (one check). Google Sheet copy: no change, the script does not need copying again. Added by `supabase/migrations/20261225094231_import_running_sample_without_collection.sql`. Code: `pages/OldDesignImport.jsx` |
| 25 Dec 2026 | **Old designs import: "N/A" in DESIGNER is read as blank.** Nihal's sheet has N/A on 631 old designs whose designer is not known; before this the import would have added a person named "N/A" to the user master. N/A, NA, N.A. and a dash now mean no designer. A sample that is still running (no design number) still needs a real designer. Code: `NO_DESIGNER` in `pages/OldDesignImport.jsx`. No database change |
| 22 Dec 2026 | **SL NO is a running count with no gaps, on every list.** Nihal saw 8 and then 18 in Components. SL NO came from a counter that only moves forward, so a number was used up by every save that failed, was undone or was skipped because the entry already existed (the old-designs import, and the rule tests run on the live database), and by every delete. Now a new entry takes the highest SL NO of its list plus one at the moment it is saved, and when an entry is deleted the ones after it move up. All 31 lists with an SL NO were renumbered once, keeping their order (Samples 4 to 37 became 1 to 17, Components 18 became 9, Mumbai samples and the user master likewise). **Rule for new tables:** a table with an `sl_no` column gets the two triggers `running_sl_no` (before insert) and `close_sl_no_gaps` (after delete), not an automatic counter. Database: `private.set_running_sl_no()`, `private.close_sl_no_gaps()`, the counter removed from every `sl_no`. **Google Sheet copy:** no new columns; the script does not need copying again, and the sheet shows the new numbers at its next refresh. No change in the app's code, nothing to push for it to work. Added by `supabase/migrations/20261222094138_running_sl_no_without_gaps.sql` |
| 19 Dec 2026 | **The sample number no longer breaks letter by letter beside a mark.** On the Samples list, a sample with a Pre-approved (or Old) mark showed its number written downwards, because the number and the mark shared one narrow box side by side. The number now always stays on one line with the mark under it. Code: `.sample-no-cell` in `index.css`, the SAMPLE NO column in `pages/SamplesPage.jsx`. No database change |
| 19 Dec 2026 | **Pre-approved samples (see 2.1y), and the design number can be typed (see 2.1c).** A tick on the New sample form (authority All) saves the sample as final approved with both pieces completed and its design number, skipping the process, piece and approval steps. Assign design number, for every sample, now suggests the next free number and accepts a typed one that is not in use. Database: `samples.is_pre_approved`; `save_pre_approved_sample()`; `next_design_number()`; `private.give_design_number()`; `assign_design_number()` takes an optional typed number and answers with text. **Google Sheet copy:** the Samples tab has PRE-APPROVED at the end; the script adds the column by itself, so **it does not need copying again**. Added by `supabase/migrations/20261219073808_pre_approved_samples_and_typed_design_number.sql`. Code: `pages/DesignNumberDialog.jsx`, the sample form in `pages/SamplesPage.jsx`, `lib/sampleTabs.js` |
| 18 Dec 2026 | **Take photo shows on more phones.** Nihal did not see Take photo on his phone at the 1st sample image. The button was already in every picture place; the app decided "this is a phone" in one way only, which some phones (with a pen, or opened as "Desktop site") answer wrongly. It now asks three ways, so any touch screen gets the button (a touch-screen laptop too, where it simply opens the file window). Code: `isTouchDevice` in `lib/screen.js`. No database change |
| 18 Dec 2026 | **Edit is a gear sign everywhere.** Every button that said "Edit" on a row or beside an entry is now the same small gear the sample bars already had: Samples (table view), Wishlist, CAD drawings (two places), process remarks (both places), the accessory list inside a PO, and every master (the simple masters, Numbering, Sizes and ratios, Primary accessories, User master). Hovering shows "Edit". Who may edit is unchanged. The "Edit" button under a chosen picture stays as a word, because it edits the picture (crop, rotate), not the entry. Code: new `EditButton`. No database change |
| 18 Dec 2026 | **Phone: the row of tabs is one button, and pictures can be taken with the camera.** (1) On a phone, a screen's tabs (when there are more than three) no longer wrap over several lines: one full-width button names the open tab with its count, and a tap lists every tab with its count; picking one opens it. This covers every screen with tabs and the Masters. Smaller rows of tabs inside a tab, and a computer, are unchanged. (2) **Take photo** beside every Choose / Add picture button on a phone or tablet: concept image, pictures in remarks, the stage images of a sample, bill photo, the picture of a master and the profile picture. It opens the back camera; the photo goes through the picture editor and compression like a chosen picture. Before, the picture box asked only for JPG, PNG or WEBP files, and on many phones that hides the camera. Not shown on a computer. Code: `Tabs`, new `CameraButton`, `isTouchDevice` in `lib/screen.js`. No database change |
| 17 Dec 2026 | **A plain message when a person's access is why something is not shown** (Nihal: "give a plain message"). (1) A link that opens a tab the person does not have: under the tabs it says "The tab this link opens is not available with your access, so “All samples” is shown instead." It goes when the person picks a tab. (2) An empty list, outside the masters, for a person who does not see everything: under the usual "nothing here" text it says they see only what is theirs and that anything else is hidden from them. Not shown to authority All or to the departments that see every sample (Management, CAD, Fabric store, Accessory store), not on the masters, and not when a search simply finds nothing. Screens were never locked by address and still are not; the database decides what a person gets. Code: `Tabs` (`settled`), `DataTable`, `useAuth().seesAll`; the person is now read together with the name of their department, and signing in falls back to the earlier way if that part is refused. No database change |
| 17 Dec 2026 | **Old designs can be brought in (see 2.1x), and long lists are drawn a part at a time.** Import old designs on the Samples screen; the Old mark and an OLD DESIGN column; Wishlist > Old designs; the design number is text; new numbers skip taken ones. Database: `samples.is_old`, `samples.imported_at`, date / designer / concept picture / series number may be empty on what was imported, `import_old_sample()`, `private.is_old_sample()`, `save_sample` and `assign_design_number` changed in place. **Google Sheet copy:** the Samples tab has BRAND and OLD DESIGN at the end, and DESIGN NO is text on every tab; the script adds the columns by itself, so **it does not need copying again**. **Every list (the shared table) now draws its first 200 rows** and offers Show 200 more / Show all underneath; search, sort, filter, grouping and export still work on every row. Measured with stand-in data, 5,000 old designs: the Samples screen took about 7 seconds to open before this and about half a second after. Added by `supabase/migrations/20261217121346_old_designs_import.sql`. Code: `pages/OldDesignImport.jsx`, `DataTable` (`DRAW_STEP`) |
| 17 Dec 2026 | **PCS type is written with a space: 2 PCS, not 2PCS** (Nihal's wording). In the app: the PCS type box of the sample form, the PCS TYPE detail of a sample, and the list column with its search, filter and export. In the Google Sheet copy: SUB CATEGORY of the Sample Export tab shows "2 PCS" in place of 2. Nothing is stored, so no database change |
| 16 Dec 2026 | **Sample Export tab in the Google Sheet copy (Nihal's own tab, filled by formulas).** Nihal added a tab "Sample Export" to the sheet copy (the first tab); the refresh script does not touch it. Row 2 holds one formula per column that fills the column from the Samples tab: date, sample no (the number only, without the prefix: LB-2466 shows as 2466; the brand is in its own column), design no, BRAND (from the start of the sample number: LB = LILLYBELL, VM = V MART), PHOTOS TO BE EXPORTED (the latest picture, in the usual order: photoshoot, else 2nd sample, else 1st sample, else concept; Nihal: "let that be as usual hierarchy"), first / final (2nd sample) / photoshoot / concept photo, denim, CATEGORY (product type), SUB CATEGORY (number of pieces, counted from the components, written as "2 PCS"), ACTIVE / NON ACTIVE (NON ACTIVE when the initial approval is No), designer. The photo columns hold the plain link, read out of the View cells of the Samples tab, so they can be used with IMAGE(). **Two things to keep in mind:** the formulas read the Samples tab **by column letter**, so a new column of the Samples tab must be added at the end, never in the middle; and **a new sample series needs its brand added** to the BRAND formula (cell D2 of that tab) |
| 16 Dec 2026 | **Mumbai samples: TIMES USED.** The Mumbai samples list in Masters has a TIMES USED column: how many samples took that Mumbai sample as a reference (0 when none). Resting the mouse on the number lists those sample numbers. It sorts, filters, groups and exports like any column. The count is over **every** sample, also the ones the person looking cannot open, so everybody sees the same number; the count shown in the References box of the sample form now uses the same number (before, a designer saw only the count of the samples they could open). Database: `mumbai_sample_use()` gives the count and the sample numbers of each used Mumbai sample to signed-in people. The Google Sheet copy is unchanged (no new field or list). Added by `supabase/migrations/20261216075845_mumbai_sample_use_counts.sql`. `SimpleListPage` takes `usage` for such a column |
| 16 Dec 2026 | **Import of Mumbai samples takes a picture link.** The import file of a master with pictures has one more column, PICTURE LINK (optional): a Google link such as `https://lh3.googleusercontent.com/d/…`, or a Drive link of any usual shape, which is turned into that form. The link is checked when the file is read (not a link, not https or not Google shows as a problem). When the row is imported the picture is **copied into the app's own file store** (Nihal chose this over keeping only the link): fetched once, compressed like any uploaded picture, stored, and the row saved with it. A row whose picture cannot be fetched is **not imported** and says why, so the link can be put right and the file imported again. A row with no link is imported without a picture, as before. The Drive file must be shared as "Anyone with the link". The browser reads the link itself when Google allows it; otherwise a small fetcher on Supabase reads it (**edge function `fetch-picture`**, kept in `supabase/functions/fetch-picture`): only for a signed-in person with authority All, only https links on Google's picture and Drive addresses, only pictures up to 25 MB, and it stores nothing. No database change, so the Google Sheet copy is unchanged. Code: `src/lib/pictureLinks.js`, `SimpleListPage` |
| 16 Dec 2026 | **A reference can be an earlier sample; References in Masters is now Mumbai samples.** On the sample form the References box is one box to type in: it finds Mumbai samples by name and earlier samples by sample number or design number, each named with its kind and shown with its small picture (pictures show once the list is 40 choices or fewer). Several can be picked, of either kind. Any sample can be picked, also one the person cannot open; a sample cannot be its own reference. Both kinds show together on the sample, in search and in exports, and the picture of either can be taken as the concept image. The master **References is renamed Mumbai samples** (tab, heading, buttons, screen search); nothing else about it changed. Database: `sample_sample_references`, `sample_reference_choices()`, one more input on `save_sample_with_materials`, and signed-in people can view the pictures of every sample. **Google Sheet copy:** the REFERENCES column of the Samples tab names both kinds together, and the Masters tab says Mumbai samples; the headings did not change, so **the script does not need copying again**. Added by `supabase/migrations/20261216071242_samples_as_references_and_mumbai_samples.sql`. The pick-list block can now show a small picture beside a choice (`image` on an option) |
| 16 Dec 2026 | **Go live: the trial data was cleared.** From today the system is live (Nihal: "clear all the data except user... we are starting this from today as live system"). Cleared: every sample with all that hangs on it, the wishlist, CAD drawings and primary accessory lists, material lists, purchase orders, and every master list filled during the trial (product types, components, collections, sizes and ratios, fabrics, fabric vendors, accessories, accessory vendors, colours, tags, references, CAD particulars). Kept: the 14 people and 3 sign-ins, departments, roles, column choices, the numbering series, the purchase settings (tolerance, receiving allowance, promise days), the signs and the Google Sheet key. Numbering starts again: the first sample is LB-3000 (VM-100000), the first PO is PO-501, the first design number 4500; because nothing has been given out, the starting numbers can be changed again in Masters > Numbering. Every SL NO starts from 1. **A copy of everything cleared is kept in the database** in `backup_20261216` (the app cannot reach it). **Not cleared: the 17 stored pictures and voice notes** of the trial; the file store refuses deletes made from the database, so they stay until removed from the Supabase dashboard (Storage > samples). The Google Sheet copy shows empty tabs after its next refresh; the script did not change. This was also the first change made to the database after the move to the other organisation, and it went through. Done by `supabase/migrations/20261216055703_go_live_clear_trial_data.sql`. **The masters must be filled again before the first sample** (see PROGRESS) |
| 15 Dec 2026 | **The Supabase project was transferred to another organisation.** Nihal transferred "SAMPLE TO PO FMS" from his own organisation to one he does not own, where he is a member. The project itself is the same: same address, same keys, same data, so the app, Vercel, the picture links and the Google Sheet script needed no change. Checked before and after: 11 samples, 14 users, 3 logins, 17 stored files, 38 database changes on record, all equal. What changed: the owner of that organisation controls its plan, billing and members, and development depends on Nihal staying a member with a role that allows building. Claude's Supabase connection was reconnected and approved for the new organisation. |
| 9 Dec 2026 | **Google Sheet copy: a Wishlist status tab that reads like the Wishlist screen.** One row per wishlist item, in the order of the screen: design / sample no, picture link, type, size, ratio, qty, CAD acc. list Yes/No, and the Order and Recd sign of each of the four lists, in the sign and colour of Masters > Symbols; wishlist id and sample no at the end. The signs follow the same rules as the screen (kept in the database function `list_state`; **a change to those rules on the screen must be made there too**). The Masters tab lists the Symbols with their meanings, as the key to the signs. A column of a sheet view whose heading ends in ORDER or RECD is sent as a sign with its colour. |
| 9 Dec 2026 | **Picture links in the Google Sheet copy, and the file store opened to link holders.** The Samples tab has Concept, 1st sample, 2nd sample and Photoshoot picture columns, the Masters tab a Picture column (references) and the Receipts tab a Bill photo column; each cell says View and opens the picture with no sign-in. For this the app's file store (`samples`: pictures, bill photos, and the voice notes and attachments of process remarks) is **open to anyone who has the link of a file** (Nihal's decision, confirmed after the consequences were set out). Files cannot be listed or browsed, each has a long random name, and adding or changing files still needs sign-in; user profile pictures are in another store and stay private. It can be made private again, which stops every shared link. A column of a sheet view whose heading ends in PICTURE or PHOTO is sent as a link. |
| 9 Dec 2026 | **Google Sheet copy.** A Google Sheet can hold a copy of the data, refreshed by an Apps Script inside the sheet on a timer (5 to 60 minutes) or from its menu "FMS copy". Twelve tabs: Samples, Process log, Sample fabrics, Sample accessories, Wishlist, CAD drawings, Material lists, PO lines, Receipts, PO follow-ups, Masters, Users, plus "About this copy" with the time of the last refresh. It only reads: nothing typed in the sheet comes back. Screen: Masters > Google Sheet copy (authority All): Copy the script (comes with this app's address filled in), Make the key (shown once; only its fingerprint is kept; a new key stops the old one), and when the sheet last asked for the data. Database: one view per tab in the `sheet` schema (the columns of a view are the headings of its tab, so a new column or tab needs no change to the script), `sheet_export(key)`, `new_sheet_copy_key()`, `sheet_copy_status()`. The script is also kept in `docs/google-sheet-copy.gs`. Not in the copy: pictures, and the quantities the app works out for a material list. |
| 9 Dec 2026 | (1) **Default promise days.** Masters > Numbering has one number for each of six kinds of PO (primary fabric, secondary fabric, primary accessory, secondary accessory, open fabric order, open accessory order), all 7 to begin with, set by authority All. A PO form comes with the number of its kind already in the Promise days box; a box left empty still takes it, in the form and in the database, so every PO line has a promised date. A change is for POs raised after it. (2) **Wash types.** A wash is any process with "wash" in its name. Sending a piece to a wash asks for two **Wash type** boxes from one new master, Wash types (Masters): the first is required, the second optional and different from the first; a wash type not in the list can be added on the spot by a person who may send that sample. **Remarks** (optional, up to 500 letters) can be written when sending a piece to any process. Both show in the process log of the sample, in Process log, in Out at on the Process tab and when receiving. Database: `wash_types`, three new columns on `sample_process_entries`, functions `send_sample_to_process`, `correct_sample_entry`, `add_wash_type`; the older `send_sample_process` and `correct_sample_process` stay underneath them. |
| 5 Dec 2026 | **CAD drawing banner:** the wishlist ids are replaced by a count, "Wishlist items: N" (a dash when none); resting the mouse on the number lists each wishlist item with its size and qty. |
| 5 Dec 2026 | **The description of a tab is behind an i button** beside the name of the screen (first put at the end of the tabs, moved the same day), on every screen that had one as text: Samples (Process to Design no), Wishlist, CAD drawings, Material lists, Fabric and Accessory receiving, Process log. One shared component (`TabNote`); new tabs use it instead of writing a paragraph. |
| 5 Dec 2026 | **Computer view of bars:** the bar stays one row; the detail columns are all the same width with a wider, even space between them, and the picture fills its column from top to bottom of the bar (its IMAGE label is dropped) without making the bar taller. **Phone:** the space between columns is wider too. |
| 5 Dec 2026 | **Phone rule for every bar with its own layout:** the columns are all the same width, so the distance between them is even; the picture fills its column from top to bottom of the row (the whole picture is still shown) and never makes the bar taller; buttons take the width of their column and wrap onto a second line if needed. Applied to All samples, Completed, Running, Process, Mark completed, Fabrics, Accessories, Approval and Design no. |
| 5 Dec 2026 | **Bars line up like a table, on every bars screen.** The list owns the columns and every bar borrows them, so the same detail starts at the same place on every bar whatever its buttons or text (before, each bar sized its own button column and pushed the rest sideways). Inside a bar every detail starts on the same line. On the phone the tabs with their own layout share their columns the same way, an empty detail keeps its place with a dash so nothing after it moves, and the second banner of a sample is four equal parts. Standing rule for new bars screens: never give a single bar its own column widths. |
| 5 Dec 2026 | **Phone view, All samples, Completed and Running:** the bar of a sample is two banners and three columns. Banner 1 (tinted): the sample number, bigger, the design number beside it when there is one, and Edit as a settings sign at the far right. Banner 2: status, initial approval, final approval, times in the wishlist. Below: the image; designer, product type (in full, wrapping) and collection stacked; 1st piece, 2nd piece, fabric status and accessory status stacked. The computer view is unchanged. The table can now be given its own phone layout for a bar (`renderPhoneBar`). |
| 5 Dec 2026 | **Phone view, Design no tab of Samples:** under the sample number banner, the image, then Approved by and Final approval on stacked, then the Assign design number button. |
| 5 Dec 2026 | **Phone view, Approval tab of Samples:** under the sample number banner, four columns: the image; 1st piece, 2nd piece and Sent to CAD stacked; Initial approval and Changes requested stacked; the buttons stacked. Latest remarks go underneath, full width. |
| 5 Dec 2026 | **Phone view, Accessories tab of Samples:** under the sample number banner, one row with the image, then the status, then the Add / Edit accessories button. The accessories count and vendor codes go underneath, full width, when there are any. |
| 5 Dec 2026 | **Phone view, Fabrics tab of Samples:** under the sample number banner, the image is on the left, Fabrics and Components without fabric (counts) are stacked in the middle, and the status with the Add / Edit fabrics button under it is on the right. Vendor codes go underneath, full width. |
| 4 Dec 2026 | **Phone view, Process and Mark completed tabs:** under the sample number banner, the image is on the left, the 1st and 2nd piece statuses are stacked in the middle, and the buttons are on the right (one under the other). On Mark completed, Processes done is a banner of its own under that row; on Process, Out at and Days out are a banner of their own, shown only while a piece is out. Where a piece is out, days out and the like go underneath, full width. |
| 4 Dec 2026 | **Phone view, work tabs of Samples (Process to Design no):** the sample number is a tinted banner across the top of its bar, with the open/close button on it; the other details sit under it using the full width. |
| 4 Dec 2026 | Every raised PO bar on Fabric POs and Accessory POs has a small **copy sign** button (hover shows the whole WhatsApp message): one click copies the message, and the sign turns into a green tick for a moment. A cancelled PO has no button. If the browser refuses to copy, the message box opens instead. |
| 4 Dec 2026 | (1) **Purchase orders is two screens: Fabric POs and Accessory POs.** Each has the tabs Primary, Secondary, Open orders, All and PO lines. (2) **A PO is a bar**: PO no, order date, sample no – design no together, status, vendor code, open order, lines. Inside the bar: wishlist id, amount, receiving, remarks, raised by and on, and the lines of the PO. The **vendor name is not shown** on these screens (code only). (3) **A PO is either primary or secondary, never both**: a PO raised from a list carries the materials of that list only, and the database refuses a PO whose lines mix the two. A secondary PO still waits until a primary fabric of the item is ordered. An open order has no level and sits under Open orders; opened from Fabric POs it is a fabric order, from Accessory POs an accessory order. (4) **Every date shows as D-M-YY** (4-12-26; with time: 4-12-26, 05:56 pm) on every screen, the PO PDF and the WhatsApp message. Boxes where a date is picked keep the browser's own format. |
| 4 Dec 2026 | Samples screen, **Fabrics tab**: Fabrics and Components without fabric show **how many** (a dash when none); hover lists them (each fabric with its components and vendor code). **Accessories tab**: Accessories shows how many, hover lists each with its vendor code. Search, filter and export still use the names. |
| 4 Dec 2026 | **Material lists screen, every tab:** CAD drawings shows **how many** (a dash when none), with the drawings on hover. The status of a list and its progress are **one column with one sign** (the Order signs of Masters > Symbols: cross list not made, circle made and nothing ordered, square partly dealt with, tick everything ordered, dash nothing to order); the status in words, the progress ("1 of 2 dealt with") and the materials show on hover. The separate Progress column is gone. Clicking the sign still opens the list. Search, filter and export still use the words. |
| 4 Dec 2026 | The **work tabs of the Samples screen are bars too**: Process, Mark completed, Images, Fabrics, Accessories, Approval and Design no. The bar shows what the work needs and its buttons; **designer, product type and collection are not on the bar** (Columns can bring them back). Opening a bar shows the whole sample, the same as on All samples. For every bars screen: the buttons of a bar take the width they need, and on a phone the open/close button sits in the corner so the fields use the full width. |
| 4 Dec 2026 | On the **Samples screen the Wishlist column shows only how many times** the sample is in the wishlist (a dash when none). Resting the mouse on the number lists the items: wishlist id, size and ratio, qty. Search and export still use the wishlist ids. |
| 4 Dec 2026 | The **Wishlist screen is bars** like Samples. On the bar: the design number (the sample number until there is one), image, type (New or Repeat), size, ratio, qty, **CAD accessory list Yes or No**, and for each of the four lists **two signs: Order** (tick everything ordered, square partly ordered, circle list made and nothing ordered, cross list not made, dash not applicable) **and Received** (circle all due, square partly received, tick all received, dash nothing ordered). Every sign shows the materials of its list on hover. Everything else (wishlist id, sample no, design no, sets, drawings, the four statuses in words, designer, product type, collection, added by and on) is inside the bar; Columns can move any of it. New master **Symbols** (Masters > Symbols): the sign and the colour of each of the nine meanings, changed by authority All, all purple to start. Plain signs are used so they take the colour; a picture emoji keeps its own colours. Database: table `status_symbols`. |
| 3 Dec 2026 | (1) The primary fabric list shows the **secondary fabric of the same drawing, to look at only** (the saved secondary list when there is one, else the secondary rows of the drawing). (2) **The other lists wait for one primary fabric**: the secondary fabric and both accessory lists become pending, and their POs can be raised, once at least one primary fabric of the item is ordered (or the primary fabric list needs nothing more). Before, the whole primary fabric list had to be dealt with. A PO that carries a primary fabric may carry other fabrics too; one with none is refused until then. Kept by the screens, not by the database. (3) From a fabric list the drawing can be opened with **View drawing, Edit drawing (CAD team) and Change fabric (sample people)**, on top of the list; the list stays as it was, with what was typed, and shows "The drawing has changed" after a change. (4) **A trail above the title** of a box shows the way there and back ("Material lists › Primary fabric list: … › CAD"); a step is a button; the first step does not close a list with unsaved work. (5) **List status wording**: Updated is now **Confirmed** (confirmed, nothing ordered yet); a list with some materials on a PO and some waiting is **Part PO raised** (Part not required when the only ones dealt with were marked not required) |
| 3 Dec 2026 | A **colour specific** accessory follows the **Base colour** or a **Neutral colour**; Alternate colour is no longer offered (what had it was changed to Base). A neutral colour must be **named** in a box beside the choice (kept as `neutral_colour`, in capitals like the other colour names). The name shows wherever the colour of the accessory shows, and a PO for that accessory starts with it as its colour. Applies to primary and secondary accessories. The name is required by the screen; older neutral lines without a name ask for it the next time they are changed. Added by `supabase/migrations/20261203114808_neutral_colour_name.sql` |
| 3 Dec 2026 | **Instructions are behind an "i" button everywhere.** A line that explains how to use a form or screen is no longer written on it: a small i button holds it and shows it on hover, on a tap, or on Tab. This covers the note under every screen title, the help of every form box (`Field` and `Tick`: `hint` is now the i button, the new `note` stays visible), and the grey lines in the forms. What stays visible is what is true right now: errors, warnings, counts, "nothing added yet", who and when. **New standing rule for every screen.** On the primary accessory list the chips are bold, in amber and pista by turns (a picked one is dark green), and Not required sits at the bottom with "Click Not required if there is no primary accessory." |
| 30 Nov 2026 | **Every material list opens as a short list**, one line per material: name, what is needed, vendor and rate (both still filled on the line), where it stands, and Not required / Remove. The details (fabric: fabric name, msrmnt, pcs in layer, paina, by-product; accessory: qty type, size groups, colour) show when the line is clicked and close on a second click. A line added by hand or by ticking starts open; when a save is refused, every changeable line opens so what is missing can be seen. **Each row of a PO from a list has Not required** too: marking it there takes the material off the PO and off what is pending, keeping what was typed on the PO |
| 30 Nov 2026 | Every CAD drawing shows **who entered it and when** on its heading; the Fabric pending and All rows lists of the CAD screen have ENTERED BY and TIMESTAMP columns |
| 30 Nov 2026 | **A wishlist quantity is always full sets** of its size and ratio. A quantity that is not goes up by itself to the next full set (1000 with 9 pcs in a set becomes 1008) when the box is left or the size or ratio is changed, with a note saying so: when adding to the wishlist, when correcting an item, and on the PO form. The database does the same on every save (trigger `wishlist_entries_full_sets`), so it holds whatever screen saves it. Items saved before stay as they are until their quantity or size is changed. Added by `supabase/migrations/20261130084842_wishlist_qty_in_full_sets.sql` |
| 29 Nov 2026 | Eight changes to POs and views. (1) On a CAD drawing an assigned primary accessory list has **View and Edit**; resting the mouse on View shows the list in short (name, quantity, colour). View is read only. (2) **The drawing has changed**: a fabric material list is a copy of its drawing, so when the drawing changes later the list says so on each row with the old and new values and an **Update from drawing** button (also Update all); a row already ordered or marked not required only warns. The Material lists screen marks such a list with "Drawing changed". A vendor or rate the drawing leaves empty is not a change. (3) The **wishlist quantity** can be changed on the PO form by the people who raise the PO; everything needed is worked out again and the new quantity is saved on the wishlist item when the PO is raised (`set_wishlist_qty`). (4) Beside the qty a short **≈ pcs** says how many garment pieces the qty covers. (5) **Primary accessory pending goes straight to the PO**: Raise PO takes in the list set up with the CADs and confirms it by itself, and the PO opens with the vendor chosen there; accessories with details pending on the CAD list are shown but cannot be ordered. Open list is still there. (6) Every PO from a list is a **short list, one row per material**, with a tick (an unticked row is left for another PO), View (full details) and Edit (opens the list of that row; what was typed on the PO is kept). Open orders and changing a raised PO keep the full form. (7) After a PO is raised a box **confirms it with its number and its WhatsApp message**, with Copy message, and **Send on WhatsApp** when the vendor has a WhatsApp number; a raised PO gives the message again from Purchase orders. Fabric vendors and Accessory vendors have an optional **WhatsApp number** (10 to 15 digits; a 10-digit number is taken as Indian). (8) In the wishlist and on Material lists every list status, the CAD accessory list and the CAD drawings show their details on hover. Added by `supabase/migrations/20261129163327_vendor_whatsapp_and_wishlist_qty.sql` |
| 29 Nov 2026 | On the CAD drawings screen, the **heading band** of one drawing after another takes alternate colours (light green, deeper green, light green…). The rows and cells inside stay as they were |
| 29 Nov 2026 | Seven changes. (1) **Alternate row colours** on every list and table; each CAD drawing is a box of its own with a coloured edge and heading band. (2) **Drawing name** on every CAD: required on the form, need not be different from other drawings, shown on the drawing, in the CAD lists and in the Drawing dropdown of the primary fabric list as "Name · CAD number". Drawings made before this show their CAD number until named; a copy starts with no name. The name is required by the screen; the database accepts a drawing without one. (3) **References** say **Physical piece present** or **Concept only**: required when adding or changing, blank on older ones, a column in the list and in the import template. (4) The **concept image** of a sample can be taken from the picture of a chosen reference instead of uploading. (5) The primary accessory list shows the primary accessories as **chips with the number of different designs** each is used on, the most used first; a click adds or takes away. The pick-lists there show the same counts and order. (6) The **Reference pick-list** of a sample shows how many samples use each reference, the least used first. (7) In an accessory table, **Same pcs per size group** and **Colour specific** are at the top. Added by `supabase/migrations/20261129092153_cad_names_and_reference_piece_type.sql` |
| 28 Nov 2026 | **Process remarks**: a new screen under Sampling, and a section inside every sample, for remarks that production must follow. Each is tagged to departments and processes and holds typed notes, voice notes and pictures (see 2.2a). **Voice notes are limited to 90 seconds** everywhere, except for authority All. Added by `supabase/migrations/20261128121605_process_remarks.sql` |
| 28 Nov 2026 | Lists that are **Not required**. A wishlist item's list shows Not required instead of Pending, and counts as dealt with, when: (secondary fabric) its drawing has no secondary fabric row - worked out on the screen from the drawing its primary fabric list was made from, or else every CAD of its size; (primary accessory) the CAD team marked the sample and size as having no primary accessory, with "Not required" on the empty primary accessory list (`primary_accessory_none`, `set_primary_accessory_not_required`) - this also takes it off Accessory pending; (secondary accessory) the people who look after the sample chose "Not required" on the empty secondary accessory list (`material_lists.not_required_at`, `set_material_list_not_required`). The two marks can be undone, and adding an accessory takes them away. Shown on the Wishlist, Material lists, the CAD and inside each list (migration `lists_not_required`) |
| 28 Nov 2026 | **By-product consumption** on CAD drawing rows: cloth a garment needs that is not in the drawing (a flower, piping). A row can have several, each as item, metres of cloth, pieces made from it, and pieces on one garment; cloth per garment = metres / pieces made x pieces per garment. Entered under the row on the CAD form ("+ By-product"), shown under the row on the CAD and in All rows. When the row is brought into a fabric material list its total comes along as BY-PRODUCT (MTR / PC), which can be changed there, and is added to the cloth needed before the tolerance: (Msrmnt / pcs in layer + by-product) x wishlist quantity. Kept as `cad_rows.by_products` and `material_items.by_product` (migration `cad_by_product_consumption`) |
| 28 Nov 2026 | Seven changes. (1) CAD drawings has an **Accessory pending** tab for the CAD team: one row per sample and size with a CAD whose primary accessory list is not added or has details pending, with views All, Not added, Details pending. (2) Number boxes work sums out (1+2, 2*3, (10-4)/8) on leaving the box or Enter; whole-number boxes round; the PO Qty box is left out because + means one qty per colour there (`lib/calc.js`). (3) A primary accessory list can be brought in from another size of the same sample; the size groups are fitted to the new sizes and nothing is doubled. (4) **Send to CAD** is a third step beside the initial and final approval (first built as a choice of the initial approval, changed the same day): a sample that is not final approved yet but needs its drawing is sent to CAD by Management, with a confirmation; it is then ready for CAD (Pending drawing, New CAD, primary accessory list) while the wishlist and design number still wait for the final approval. It needs no approval first, cannot be done on a closed sample, and authority All can take it back until a CAD is made. The button is in the Approvals section of a sample and on each row of the Approval tab of Samples (with a SENT TO CAD column). Kept on the sample as `sent_to_cad_at` / `sent_to_cad_by`, done with `send_sample_to_cad` (migrations `send_to_cad_as_its_own_step`, `send_to_cad_messages`). (5) The secondary accessory material list starts with a tick list from the whole accessories master (or a typed new name), then one table per accessory. (6) Pick-lists are typed into directly: the line to type in lies on the box itself, typing with the cursor on a box starts the search, Enter or Tab takes the first match or adds the new name. This also fixed the cursor not landing in the search line when a list opened. (7) Every column of a CAD drawing row is required (migration `send_to_cad_and_required_cad_columns`) |
| 28 Nov 2026 | Primary accessory list reworked. Step 1: the accessories of the design are ticked from the new **Primary accessories** master (a new name can be typed and joins the master). Step 2: one table per ticked accessory, all open at once, starting with the unit from the master. Details can be filled now or later: a table left empty is saved as **Details pending**, shown on the table, the CAD, and the wishlist (CAD ACCESSORY LIST: Pending, Details pending, Added). An accessory with details pending cannot be brought into the primary accessory material list yet. Accessories already on a list were marked primary (migration `primary_accessory_master_and_details_later`). The same accessory can be on a list more than once: "Add accessory" opens one more table where any accessory is picked, also one already on the list or one not ticked, or a new name is typed (migration `primary_accessory_more_than_once` takes out the once-only rule of the first version). Unticking an accessory takes away all its tables. The material list brings in every line, also repeats |
| 28 Nov 2026 | Pieces are completed in order: the 2nd sample only after the 1st; the 1st cannot be reopened while the 2nd is completed (database and screens). A colour specific accessory can follow Base, Alternate or **Neutral** colour. Number boxes take .87 (it becomes 0.87). On the CAD form, No. of pcs in layer is filled with the pcs in a set of the chosen size and ratio from the Sizes and ratios master, on every row where it was not typed; typing over it keeps the typed number (migration `pieces_in_order_and_neutral_colour`) |
| 27 Nov 2026 | Corrected the entry below: the Qty box stays the qty of one colour. It now changes by itself as colours are picked (needed qty divided by the colours, rounded up to the next 5) until a qty is typed. Screen change only |
| 27 Nov 2026 | PO qty is the total of the line and is divided between the colours (each share rounded up to the next 5) instead of being multiplied by the number of colours. Screen change only: the database already takes one number per colour |
| 27 Nov 2026 | The side menu stays in place while a screen scrolls (it scrolls on its own when taller than the window; the phone drawer is unchanged). Fabric material lists: the FROM column is now PARTICULARS and shows only the particulars; the drawing is named once on top |
| 27 Nov 2026 | Fabric pending counts a CAD until every row has fabric, vendor and rate, and has two views: All and Partly filled. Screen change only |
| 27 Nov 2026 | Fabric material lists take their rows from one drawing: a Drawing dropdown on the primary fabric list when the item has several CADs; the secondary fabric list follows it. Screen change only |
| 27 Nov 2026 | Wishlist items use every CAD of their sample, size and ratio by themselves; assigning removed from the screens. The size of a CAD or wishlist item is now kept once a material list exists, not once assigned (migration `wishlist_items_use_cads_of_their_size`) |
| 27 Nov 2026 | Pending drawing also lists approved samples with no wishlist item and no CAD; each CAD shows how many material lists used it; message boxes after creating a CAD and after assigning. Screen change only, no database change |
| 27 Nov 2026 | New CAD opened from a Pending drawing item is assigned to that wishlist item on saving. Screen change only, no database change |
| 26 Nov 2026 | CAD rows carry COMPONENTS (required, one or more of the sample's components; a sample with one component needs no picking) and EFFICIENCY %. The CAD form shows the sample's picture. Added by `supabase/migrations/20261126130457_cad_components_efficiency_and_accessory_colours.sql` |
| 26 Nov 2026 | Accessories (the CAD primary accessory list and both accessory material lists) are either general (one colour, which can be named) or colour specific (following the Base colour or an Alternate colour); a "Same pcs per size group" tick types the pieces once. The PO says how each accessory is coloured |
| 26 Nov 2026 | Column choices are now kept with the person in the database (`user_preferences`), so they survive a refresh, another browser or a phone. Added by `supabase/migrations/20261126130632_user_preferences.sql` |
| 26 Nov 2026 | Samples: the image is the first detail on a bar; creating a sample shows a message with its number. Process log: Send to process from there. Pick-lists: Tab does what Enter does (takes the typed new name or the first match) and moves on |
| 26 Nov 2026 | Fix: every picture upload failed with "permission denied for function can_receive" after the receiving step, because the receipt photo rule used a function signed-in people could not run. Fixed by `supabase/migrations/20261126101657_let_picture_rules_use_can_receive.sql`. Lesson: a function used in an access rule must be runnable by signed-in people, and picture uploads must be part of the rule checks |
| 26 Nov 2026 | Samples screen and Process log given All, Completed and Running tabs. A sample is Completed when both its pieces are marked completed; a process is Completed when it has been received back |
| 26 Nov 2026 | Sample bars lined up: every bar has the same details in the same places (an empty one shows a dash), with labels on one line and values starting at the same height |
| 26 Nov 2026 | Standing rule added and built into the shared list: the data on every list is centred and long text wraps (headings too) |
| 26 Nov 2026 | `vercel.json` added so the app can be published on Vercel: every address is served by the app, so a refresh or a saved link does not show "not found". Vercel needs the two settings from `.env.local`, and Supabase needs the published address under Authentication > URL Configuration |
| 26 Nov 2026 | Screen search added to the side menu, with the shortcut Ctrl+K |
| 26 Nov 2026 | Receiving built: Fabric receiving and Accessory receiving screens, receipts in parts, lot numbers by colour from lot series, item name change at first receipt, receiving allowance, mark complete, follow-ups, departments Fabric store and Accessory store. Added by `supabase/migrations/20261126065917_po_receiving_lots_and_followups.sql` |
| 26 Nov 2026 | Masters brought into one screen: the menu has a single Masters link, and every master is a tab on it, in alphabetical order (the list is in `src/lib/masters.js`). The old address of each master still opens its tab |
| 26 Nov 2026 | CAD form: a new CAD table starts with 5 rows; rows left empty are dropped when it is saved |
| 26 Nov 2026 | Samples screen made accordion style: All samples is a list of collapsible bars, and an opened sample has collapsible sections that all start closed and show their summary |
| 25 Nov 2026 | Material lists and purchase orders built: four lists per wishlist item, Confirm list, Not required, one PO per wishlist item and vendor, open orders, PO PDF, Colours master, PO numbering and fabric tolerance in Numbering, pcs of each size in Sizes and ratios. Added by `supabase/migrations/20261125180234_material_lists_and_purchase_orders.sql` |
| 25 Nov 2026 | CAD drawings and the primary accessory list built, with department CAD, CAD particulars master and single sizes in the Sizes and ratios master. Added by `supabase/migrations/20261125112929_cad_drawings_and_primary_accessories.sql` |
| 25 Nov 2026 | Wishlist built: Sizes and ratios master, wishlist entries at final approval or later, Wishlist screen with Newly approved and Add repeat. Added by `supabase/migrations/20261125081337_wishlist_and_size_ratios.sql` |
| 25 Nov 2026 | Design numbers added (Design no tab, one plain series set in Numbering) and the accessory list of a sample (Accessories tab, Accessories and Accessory vendors masters). Added by `supabase/migrations/20261125072608_design_numbers_and_sample_accessories.sql` |
| 25 Nov 2026 | Process and Mark completed tabs changed to one row per sample, showing both pieces |
| 25 Nov 2026 | Fabrics tab changed to one row per sample, with a fabric status: Pending, Incomplete or Completed |
| 24 Nov 2026 | Fabric list added to samples (fabric name, for components, vendor code, rate), with a Fabrics tab, a Fabrics master and a Fabric vendors master. Added by `supabase/migrations/20261124131621_sample_fabrics_and_fabric_vendors.sql` |
| 24 Nov 2026 | Numbering: every series has a name; the sample form lists series by name while sample numbers still use the prefix. Added by `supabase/migrations/20261124115500_series_name.sql` |
| 24 Nov 2026 | References now carry their picture in Masters and a sample can have several of them (the separate reference picture on the sample is gone). Tags added: a Tags master, and optional #tags on every sample that can be added on the spot |
| 24 Nov 2026 | Approval rules revised: "1st approval" renamed "initial approval" and can be repeated while it is Maybe, with the number of times changes were requested shown; an initial approval of No closes the sample and everything on it stops |
| 24 Nov 2026 | Samples screen given a tab per activity (All samples, Process, Mark completed, Images, Approval), each listing only what is waiting |
| 24 Nov 2026 | Step 3 built: process log for the two pieces, piece completion, stage images, 1st and final approval, Process log screen, Processes and Vendors masters |
| 24 Nov 2026 | Category details added to samples: PCS type (automatic), denim type, product type and collection, with Product types and Collections masters |
| 24 Nov 2026 | Components added: a Components master, and a required multi-pick COMPONENTS field on every sample |
| 24 Nov 2026 | First real sample created by Nihal on the live database |
| 24 Nov 2026 | Thumbnails changed to show the whole picture instead of trimming the edges |
| 24 Nov 2026 | Standing rule 13 added and built: pictures fill the popup and the editor preview |
| 24 Nov 2026 | Standing rule 12 added and built: picture editor (rotate, crop, compress) on every picture upload |
| 24 Nov 2026 | Sample form laid out in three sections: Sample details (prefix, creation date, designer, reference), Pictures (concept image, reference image), Remarks |
| 24 Nov 2026 | Standing rule 11 added and built: clicking a row in a master opens Edit |
| 24 Nov 2026 | Standing rules 9 and 10 added and built: export to PDF, Excel and CSV on every list; import with template on every master (user master, departments, designations, roles, numbering, references) |
| 24 Nov 2026 | Standing rules 7 and 8 added and built: group by two levels on every list, folding side menu. Theme changed to soft emerald, inspired by Lycra Tracker |
| 23 Nov 2026 | Two standing rules added and built into the shared blocks: column selector on every list, and phone layout everywhere |
| 23 Nov 2026 | Step 2 built: Numbering master, References list, sample creation with automatic sample number, reference, and remarks (text, voice, pictures) |
| 23 Nov 2026 | Step 1 built: department, designation and role lists, user master, sign-in, and all reusable building blocks |
| 23 Nov 2026 | Sample creation headers and the DESIGNER pick-list rule agreed |
| 23 Nov 2026 | Project uploaded to GitHub for the first time |
| 23 Nov 2026 | Project notes added: this bible, progress, future, decisions |
| 23 Nov 2026 | Project set up: Supabase project created, React starter in the project folder, GitHub repository created, starter page confirmed "Connected to the database" |
