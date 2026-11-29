// Cupd's live facts, in one place. Everything on the site that mentions
// Cupd's users, launch, or links reads from here, so an update is a
// one-file change.
//
// All user figures on this site are REGISTERED users (accounts created) —
// not active users, and not downloads. Keep it that way, and keep the
// numbers honest: nothing on this site invents stats.

export const cupd = {
  // The current figure. Update this whenever you like — the hero ticker,
  // project card, and experience entry all follow it.
  registeredUsers: 1500,

  // A fixed, historical milestone. Don't change this when the count above
  // grows — it records what happened in the first weeks after launch.
  launchMilestone: {
    registeredUsers: 1500,
    period: "in under seven weeks",
  },

  launched: "13 October 2026",
  platformStatus: "Live on iOS",
  siteUrl: "https://cupd.co.uk",
  appStoreUrl: "https://apps.apple.com/gb/app/cupd/id6807595424",
};

const fmt = (n: number) => n.toLocaleString("en-GB");

/** Current count, e.g. "1,500+ registered users" */
export const cupdRegisteredUsers = `${fmt(cupd.registeredUsers)}+ registered users`;

/** Fixed launch milestone, e.g. "1,500 registered users in under seven weeks" */
export const cupdLaunchMilestone = `${fmt(cupd.launchMilestone.registeredUsers)} registered users ${cupd.launchMilestone.period}`;

/** Only says something once the current count has passed the milestone. */
export const cupdSinceMilestone =
  cupd.registeredUsers > cupd.launchMilestone.registeredUsers
    ? ` It now has over ${fmt(cupd.registeredUsers)} registered users.`
    : "";
