/** Social point rules. Only the server reads these to decide a number. */

/** Social points an author loses when an admin upholds a report and removes their content. */
export const REPORT_UPHELD = 10;

/** Points the receiver gains for one award. */
export const AWARD_POINTS = 5;

/** Awards one learner may give in one IST day. */
export const AWARDS_PER_DAY = 3;

/** Social points votes can add to one learner in one IST day. Beyond it a vote still counts in the score but gives no points. */
export const VOTE_GAIN_PER_DAY = 50;

/** Social points votes can take from one learner in one IST day, so a pile-on cannot sink anyone. */
export const VOTE_LOSS_PER_DAY = 25;
