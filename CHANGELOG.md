# Changelog

What changed in each version, for developers. People see the notes in `version.js`.

## [1.11.0] - 2027-01-01

### Added
- “How many in one?” coin practice. Saved information is now shape 8, which adds its count.

## [1.10.0] - 2027-01-01

### Added
- Number range, chosen separately for counting, addition and subtraction: up to 10, 20, 50 or 100. Saved information is now shape 7, upgraded with nothing lost.

## [1.9.1] - 2027-01-01

### Fixed
- The built-in breaks are listed under Break reminders.

### Removed
- “Have a snack.” A saved choice is not shown at breaks, and stays until the person removes it.

## [1.9.0] - 2027-01-01

### Changed
- Shared kit 2.3.1 (from 2.2.3), with its checks. The walkthrough uses `Kit.walk()`, and covers the erase button and Next.
- Added `npm run check:standards`, which warns about standards an app is missing.

## [1.8.0] - 2027-01-01

### Added
- Sets of 5, 10 or 15 cards, chosen in the menu. The default is 15.

### Changed
- Count things goes up to 20.

### Fixed
- The check mark on a chosen reminder sat on its own line.

### Saved data
- Shape 6 adds `set`, and `size` for a set under way. Upgraded progress gets 15, and an unfinished set stays at five.

## [1.7.0] - 2027-01-01

### Added
- An answered card stays up until Next is tapped, and is read aloud.
- A button beside each question reads it again.

### Changed
- The coin chart is hidden until See the coins is tapped, and the coin description sits under the question.
- Erase is now Erase one, outlined in the warning color, with a short hint.
- Break reminders are a ready-made list. Typed reminders from earlier versions are kept, and can be removed. The saved shape is unchanged.
- Feedback pictures are open (`pictures: 'open'`), with typed reminders still covered.

## [1.6.0] - 2027-01-01

### Added
- Blocks on addition and subtraction cards can be tapped to count on or count down.

## [1.5.0] - 2027-01-01

### Changed
- Coin pictures are photos of real coins, replacing the placeholder drawings. Photo metadata was removed.

## [1.4.0] - 2027-01-01

### Added
- You solved it keeps the finished sum and writes out each column.

### Changed
- The borrowed 1 in subtraction is small, raised and colored.

## [1.3.0] - 2026-12-31

### Changed
- Topics are named Addition and Subtraction.
- Solve It With Me is laid out like a paper sum, with Addition (+) and Subtraction (−).
- Tens blocks are labeled and divided into ten.

## [1.2.0] - 2026-12-31

### Added
- Feedback address, which turns on the speech bubble, sending from the tester checklist, and Vote on ideas. New outside addresses: script.google.com and script.googleusercontent.com.

### Fixed
- With the speech bubble showing, the header ran off a 320 px screen at the largest text size. It now wraps onto a second row.

## [1.1.0] - 2026-12-31

### Added
- Music note in the top bar, turning reading cards by itself on and off, using the kit's `note` icon.

## [1.0.1] - 2026-12-31

### Fixed
- Counting blocks: the number showed on the leftmost block, not the one tapped. Guide me now shades and accepts only the next block; Let me try numbers blocks in tap order.

## [1.0.0] - 2026-12-31

### Saved data
- Shape 5 adds `reminders` and `place.again`. Older shapes are upgraded, and nothing is lost.

### Added
- Warm-up, a check-in that is never saved, own break reminders, a similar card after two misses, and a step list.
- Name and icons for AJ Math Path, made from PWA-Template 1.3.3.
- Counting practice: five kinds, guided or on your own, number line, breaks and resume.
- Addition practice: five kinds up to 100, column by column, with blocks, number line and animated carrying.
- Subtraction practice: five kinds up to 99, with animated borrowing.
- Coin practice: three kinds, with our own placeholder drawings, fronts and backs, at true relative sizes. Real photos to follow.
- Solve It With Me: coached adding and taking away for typed numbers 0 to 99. Nothing about it is saved.

### Saved data
- First version. Shape 4 adds counts for coins, shape 3 counts for subtraction and shape 2 for addition; shapes 1 to 3 (testing only, never published) upgrade and keep a copy.
