'use strict';
// What testers should try in each version. Optional: only used while "testing" is true in version.js.
// Every version in version.js needs a list here. Each line: a short id that never changes, what to do, and what should happen.
// Words in <b> are names on the screen, exactly as shown. This file is public: never put names or private details in it.
APP.tests = {
  '1.11.0': [
    ['how-many', 'Choose <b>Coins</b>, then <b>How many in one?</b>', 'Each question has a whole-number answer, and typing it works.'],
    ['how-many-help', 'Answer one wrong twice, where the answer is 25 or less.', 'The small coins appear so you can count them.']
  ],
  '1.10.0': [
    ['range-pick', 'Open <b>Menu</b>, then <b>Number range</b>, and pick 10 under <b>Addition</b>. Then choose <b>Addition</b>.', 'Only <b>Add to 10</b> shows, and its cards never go above 10.'],
    ['range-count', 'Pick 50 under <b>Counting</b>, then try <b>Count things</b>.', 'There are up to 50 blocks, and they are easy enough to tap.'],
    ['range-solve', 'With 10 still picked for addition, try 8 plus 7 in <b>Solve It With Me</b>.', 'It asks for smaller numbers.']
  ],
  '1.9.1': [
    ['always-breaks', 'Open <b>Menu</b>, then <b>Break reminders</b>.', 'Four breaks are listed under <b>Always included</b>.'],
    ['no-snack', 'Look under <b>Add more</b>.', 'There is no snack choice.']
  ],
  '1.9.0': [
    ['walk-steps', 'Open <b>Help</b>, then <b>Show me around</b>, and tap <b>Next</b> to the end.', 'Back and Next never move, and the last button is <b>Finish</b>.'],
    ['walk-top', 'On any step, look at the top.', 'The title, read aloud, Feedback and the X are on one line.']
  ],
  '1.8.0': [
    ['tick-line', 'Open <b>Menu</b>, then <b>Break reminders</b>, and tap one.', 'The check mark sits beside the words, not above them.'],
    ['set-size', 'Open <b>Menu</b>, then <b>Cards in a set</b>, choose 10, and start a new practice.', 'The card says 1 of 10, and the break comes after the tenth.'],
    ['count-twenty', 'Play a few <b>Count things</b> cards.', 'Some cards have more than 10 blocks, never more than 20.'],
    ['set-kept', 'Before updating, stop partway through a set. After updating, tap <b>Keep going</b>.', 'You are on the same card of 5.']
  ],
  '1.7.0': [
    ['next', 'Finish any card.', 'The app says what was right, reads it, and waits until you tap <b>Next</b>.'],
    ['hear', 'On a card, tap the letter A with sound waves beside the question.', 'The question is read again.'],
    ['see-coins', 'Open a <b>Coins</b> card, then tap <b>See the coins</b>.', 'The four coins and their names appear. <b>Hide the coins</b> puts them away.'],
    ['erase-one', 'Type two numbers on a card, then tap <b>Erase one</b>.', 'Only the last number goes.'],
    ['ready-reminders', 'Open <b>Menu</b>, then <b>Break reminders</b>, and tap two.', 'Each gets a check mark, with nothing to type.'],
    ['open-picture', 'Open Feedback on a card and look at the picture.', 'The question, numbers and coins can be seen.']
  ],
  '1.6.0': [
    ['count-on', 'With <b>Guide me</b>, use <b>Solve It With Me</b> for 3 plus 5, then tap each shaded block.', 'The first 3 are already numbered, and the taps count 4 up to 8.'],
    ['count-down', 'With <b>Guide me</b>, solve 8 take away 3 and tap each shaded block.', 'Blocks fade as you count down to 5.'],
    ['count-any', 'Choose <b>Let me try</b> and tap the blocks of an addition in any order.', 'Each block is numbered in the order you tapped it.']
  ],
  '1.5.0': [
    ['coin-photos', 'Choose <b>Coins</b>, then open a card and tap <b>See the coins</b>.', 'The four coins are photos, upright and clear, with the dime smallest and the quarter largest.'],
    ['coin-colors', 'Look at the penny beside the other three.', 'Only the penny looks copper. The others look silver.']
  ],
  '1.4.0': [
    ['review-add', 'In <b>Solve It With Me</b>, finish 36 plus 27.', 'You solved it shows the finished sum with the carried 1, and a line for the ones and the tens.'],
    ['borrowed-one', 'Work 42 take away 17 and look at the top row.', 'The borrowed 1 is small, raised and a different color from the 2.'],
    ['review-borrow', 'Finish 42 take away 17 the same way.', 'The 4 is crossed out with 3 above it, and the words say you borrowed a ten.']
  ],
  '1.3.0': [
    ['names', 'Look at the first screen.', 'The topics say <b>Addition</b> and <b>Subtraction</b>.'],
    ['paper-sum', 'Tap <b>Solve It With Me</b>. Type a first number, tap the lower box and type a second number. Switch between <b>Addition (+)</b> and <b>Subtraction (−)</b>.', 'The numbers are stacked like a sum on paper, and the sign changes.'],
    ['tens', 'Solve 36 plus 27. After the ones column, look at the blocks.', 'A label says Tens, and each tall block shows ten pieces.']
  ],
  '1.2.0': [
    ['header-small', 'On a phone, open <b>Menu</b>, then <b>Colors and text size</b>, and choose the largest text. Close it.', 'The speech bubble, help and menu buttons are all fully on the screen.'],
    ['send-feedback', 'Tap the speech bubble at the top, choose stars and <b>Comment</b>, write a few words and tap <b>Send</b>.', 'It says the feedback was sent.'],
    ['send-issue', 'Open <b>Menu</b>, then <b>Tester checklist</b>. On any item tap <b>Issue</b>, describe it and tap <b>Send the issue</b>.', 'It says the issue was sent.']
  ],
  '1.1.0': [
    ['sound-note', 'Tap the music note at the top, then start a card. Tap the note again.', 'A line through the note means cards aren’t read by themselves. Without the line, new cards are read.'],
    ['sound-menu', 'Tap the music note so it has a line through it, then open <b>Menu</b>.', 'It says <b>Read cards by itself: Off</b>.']
  ],
  '1.0.1': [
    ['blocks-guide', 'Tap <b>Guide me</b>, then <b>Count things</b>. Tap a block that isn’t shaded, then the shaded one.', 'The first tap asks for the shaded block. The shaded one shows 1, and the shade moves on.'],
    ['blocks-try', 'Tap <b>Let me try</b>, then <b>Count things</b>. Tap the blocks in any order.', 'Each number shows on the block you tapped, and no block counts twice.']
  ],
  '1.0.0': [
    ['name-icon', 'Add the app to your Home Screen and look at it there.', 'It’s called Math Path, with an icon of three rising blocks and a plus sign.'],
    ['count-things', 'Tap <b>Count things</b>, then tap each block. Type the number and tap <b>Check</b>.', 'Each block shows its number, and a right answer moves to the next card.'],
    ['miss', 'Tap <b>Let me try</b>, pick <b>Count forward</b>, and type a wrong answer three times.', 'First a hint, then the number line, then the answer to type. Nothing sounds or looks harsh.'],
    ['add-carry', 'Tap <b>Addition</b>, then <b>Carry a ten</b>. Add the right column, then the left.', 'The column being worked is colored. When you type the second digit, the first slides up to the next column.'],
    ['add-blocks', 'On an adding card, tap <b>Show me</b> several times.', 'One more block and one more number on the line light up with each tap.'],
    ['borrow', 'Tap <b>Subtraction</b>, then <b>Borrow a ten</b>. Take away the right column, then the left.', 'A digit is crossed out, what’s left drops in above it, and the next column shows its new number.'],
    ['coin-name', 'Tap <b>Coins</b>, then <b>Name the coin</b>. Tap a wrong name, then the right one.', 'A gentle hint shows, then the next card.'],
    ['coin-real', 'Hold real coins beside the pictures on a <b>Find the coin</b> card.', 'Say whether the sizes and colors help you match them.'],
    ['solve', 'Tap <b>Solve It With Me</b>. Type 36, keep <b>Add</b>, tap <b>Second number</b>, type 27, then <b>Start</b>.', 'The app works it with you one column at a time, ending at 63.'],
    ['resume', 'Stop on card 3 with <b>Stop for now</b>. Close the app and open it again.', '<b>Keep going</b> brings you back to card 3.'],
    ['checkin', 'On the first screen, tap <b>Hard</b>.', 'A gentle note shows. Nothing changes unless you tap <b>Use Guide me</b>.'],
    ['warm-up', 'Tap <b>Warm up</b> and finish it.', 'Three easy counting cards, then back to the first screen. Your progress counts don’t change.'],
    ['again', 'Miss one card twice, then finish the set.', 'One similar card comes at the end.'],
    ['reminder', 'Open <b>Menu</b>, then <b>Break reminders</b>, and add one. Finish a set.', 'Your reminder shows at the break.'],
    ['steps', 'Open a <b>Carry a ten</b> card.', '<b>You are here</b> marks the column, and moves on after you answer.'],
    ['break', 'Finish five cards.', 'A break idea shows, with a choice to keep going or <b>Stop for today</b>.']
  ]
};
