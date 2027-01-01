// The ONE file to change for every update: raise "version" and add a note at the TOP of the list.
// "main" is the one line people see when an update is ready. "items" is the full list, shown under What's new.
// Add the same version to the top of CHANGELOG.md. The checks fail if the two don't match.
// This file is also read by sw.js, so it must stay plain: no page code in here.
self.APP = {
  // Names the saved information on people's phones. Once an app is published, NEVER change it, or they lose sight of their data.
  id: 'aj-math-path',
  name: 'AJ Math Path',
  version: '1.11.0',
  // The template version this app was last matched with. The update-from-template skill changes it.
  template: '1.5.1',
  url: 'https://jimperry-panda2770.github.io/aj-math-path/',

  // The address that receives feedback. Blank means feedback is off and nothing is sent or stored.
  // To turn it on, see "Feedback" in docs/architecture.md. It needs Jim's approval.
  inbox: 'https://script.google.com/macros/s/AKfycbxWFeZYZ_jLXmRfDBljal0DpfrA0Yle0DkfC4VlBH9cVe7kCep90bylw1IdiAhgvQhCvg/exec',
  // Every outside address this app may contact. It must match connect-src in index.html exactly.
  hosts: ['https://script.google.com', 'https://script.googleusercontent.com'],

  // The page that lists all our apps. Blank hides the link. Leave it blank for a private app.
  more: 'https://jimperry-panda2770.github.io/app-list/',
  // Shows the share button and QR code. Use false for a private app.
  share: true,
  invite: 'Try AJ Math Path: gentle math practice for everyday life.',
  // Thank outside sources here. Never say where information is stored.
  thanks: 'QR codes are drawn with QR Code Generator by Kazuhiko Arase, under the MIT License. The read aloud icon is by Microsoft, from Fluent System Icons, under the MIT License.',

  // Settings for the shared kit. Every one is explained in docs/kit.md. Functions, such as context(), go in app.js instead,
  // because this file is also sent between sw.js and the page, and functions can't be sent.
  // The color themes. The first is the standard one. styles.css has the colors, and the swatch as .sw-name
  looks: { indigo: 'Indigo', meadow: 'Meadow', sunset: 'Sunset', fantastic: 'Fantastic' },
  // false: feedback carries no number that stays with a phone, so messages can't be tied together.
  lastingNumber: false,

  // Nothing here is private: the answers are only numbers. Reminders typed in earlier versions are marked data-private in app.js.
  pictures: 'open',

  // Shows the tester checklist from checks.js. Use false when Jim says the app is ready.
  testing: true,

  notes: [
    { version: '1.11.0', date: 'January 1, 2027', main: 'A new coin practice: How many in one?', items: [
      'Such as how many pennies are in a nickel, or quarters in a dollar.',
      'Get help, and see the coins to count.'
    ] },
    { version: '1.10.0', date: 'January 1, 2027', main: 'Choose how big the numbers get.', items: [
      'Menu, then Number range: one range each for counting, addition and subtraction.',
      'Nothing changes until you pick one.'
    ] },
    { version: '1.9.1', date: 'January 1, 2027', main: 'Break reminders now show every break.', items: [
      'Stretching, resting your eyes and the other built-in breaks are listed.',
      '“Have a snack.” is no longer offered or shown.'
    ] },
    { version: '1.9.0', date: 'January 1, 2027', main: 'A new walkthrough, with one step on each screen.', items: [
      'Back and Next stay in the same place.',
      'Read aloud, Feedback and an X to close are at the top.',
      'Short messages no longer cover buttons.'
    ] },
    { version: '1.8.0', date: 'January 1, 2027', main: 'A set is now 15 cards, and you can change it to 5 or 10.', items: [
      'Choose 5, 10 or 15 cards in Menu, then Cards in a set.',
      'Count things now goes up to 20.',
      'A check mark on a chosen button now stays on the same line.'
    ] },
    { version: '1.7.0', date: 'January 1, 2027', main: 'The app now waits for you to tap Next after each card.', items: [
      'What was right stays on the screen until you tap Next.',
      'A button beside each question reads it again.',
      'Coin pictures with names stay tucked away until you tap See the coins.',
      'The erase button is easier to see, and is now called Erase one.',
      'Break reminders are chosen by tapping, with nothing to type.',
      'A picture you add to feedback now shows the screen instead of covering it.'
    ] },
    { version: '1.6.0', date: 'January 1, 2027', main: 'You can now tap the blocks in addition and subtraction.', items: [
      'Guide me counts on from the first number, or counts down from the top number, one shaded block at a time.',
      'Let me try lets you tap blocks in any order.'
    ] },
    { version: '1.5.0', date: 'January 1, 2027', main: 'Coin practice now uses photos of real coins.', items: [
      'Both sides of the penny, nickel, dime and quarter are photos.'
    ] },
    { version: '1.4.0', date: 'January 1, 2027', main: 'You can look back at how you solved your own problem.', items: [
      'The You solved it screen keeps your finished sum, with what was carried or borrowed.',
      'Each column is written out in words underneath.',
      'In subtraction, the borrowed 1 is small, raised and colored.'
    ] },
    { version: '1.3.0', date: 'December 31, 2026', main: 'Clearer names, and Solve It With Me looks like a sum on paper.', items: [
      'Adding is now Addition, and Subtracting is now Subtraction.',
      'Solve It With Me stacks your two numbers, with the plus or minus sign beside them.',
      'Tall blocks are labeled Tens and show the ten pieces inside.'
    ] },
    { version: '1.2.0', date: 'December 31, 2026', main: 'You can now send feedback and vote on ideas.', items: [
      'Tap the speech bubble to send feedback.',
      'Vote on ideas is in the Menu.',
      'A problem reported in the tester checklist is now sent.',
      'Fixed: on a small phone with the largest text, the Menu button stays on the screen.'
    ] },
    { version: '1.1.0', date: 'December 31, 2026', main: 'A music note at the top turns reading on and off.', items: [
      'Tap the music note to turn reading cards by itself off or on. A line through it means off.'
    ] },
    { version: '1.0.1', date: 'December 31, 2026', main: 'Counting blocks now follows your taps.', items: [
      'Guide me shades the block to tap next.',
      'Let me try counts in any order, and each number shows on the block you tapped.'
    ] },
    { version: '1.0.0', date: 'December 31, 2026', main: 'The first version of AJ Math Path.', items: [
      'Five kinds of counting practice, with Guide me and Let me try.',
      'Five kinds of addition, one column at a time, with blocks and a carried ten you can watch.',
      'Five kinds of subtraction, with borrowing shown step by step.',
      'Coin practice with placeholder drawings until photos are ready: name a coin, find it, or say what it’s worth.',
      'Solve It With Me: type your own problem and be coached through it.',
      'A warm-up, and a quick check-in on how today is going.',
      'A “You are here” list on sums with more than one step.',
      'A similar card again after a tricky one.',
      'A break idea after every five cards, with room for your own reminders, and your place is kept.'
    ] }
  ]
};
