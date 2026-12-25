/** Aid words that a newcomer may not know, in plain English. The panel and the pages show the same list. */
export const WORDS: readonly { word: string; meaning: string }[] = [
  { word: 'Credits', meaning: 'How US colleges measure a class. Most classes are 3 credits. 12 credits is usually full-time, about 4 classes.' },
  { word: 'Pell Grant', meaning: 'Money from the US government for students with financial need. You usually do not pay it back. With fewer credits, it can get smaller.' },
  { word: 'Census date', meaning: 'The day the school counts your credits for aid. Each school chooses its own. After it, a drop usually does not change your Pell Grant for this term.' },
  { word: 'W', meaning: 'Short for “withdrawn”. It shows on your transcript when you leave a class late. It is not a grade, but it counts as a class you did not finish.' },
  { word: 'Aid warning', meaning: 'Your grades or finished credits are below the school’s minimum for aid. You usually get one more term of aid to fix it.' },
];
export const WORDS_TITLE = 'What these words mean';

/** Said in the panel and again after a choice, always with a link to the ready-made email. */
export const NEXT_STEP = 'Next: ask your aid office before you decide.';
export const NEXT_LINK = 'Open the ready-made email';
