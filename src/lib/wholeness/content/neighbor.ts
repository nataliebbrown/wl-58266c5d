// ============ Living whole: ideas for loving your neighbor ============
//
// Fifty concrete acts of love, ten for each setting. Each is one sentence, specific and doable
// this week, and costs nothing beyond small things. "We love because He first loved us" (1 John 4:19).
//
// DRAFT: hand-written, for review (docs/wholeness-review.md).

import type { NeighbourIdea } from '../types';

export const NEIGHBOR_IDEAS: NeighbourIdea[] = [
  // ---- At home ----
  { id: 'home-01', setting: 'home', text: 'Do a chore someone else usually does, without mentioning it.' },
  { id: 'home-02', setting: 'home', text: 'Put your phone in another room for one meal and give the people at the table your full attention.' },
  { id: 'home-03', setting: 'home', text: 'Write a short note telling someone at home one thing you love about them, and leave it where they’ll find it.' },
  { id: 'home-04', setting: 'home', text: 'Ask someone at home, “How can I pray for you this week?” and then do it.' },
  { id: 'home-05', setting: 'home', text: 'Apologize for something you’ve been avoiding owning, simply and without excuses.' },
  { id: 'home-06', setting: 'home', text: 'Make someone’s favorite drink or snack and bring it to them for no reason.' },
  { id: 'home-07', setting: 'home', text: 'Call or message a family member who lives far away and ask how they’re really doing.' },
  { id: 'home-08', setting: 'home', text: 'Let someone else choose the movie, the meal or the plan this time, gladly.' },
  { id: 'home-09', setting: 'home', text: 'Bless the people you live with by name before you go to sleep tonight.' },
  { id: 'home-10', setting: 'home', text: 'Listen to someone at home for ten minutes without fixing, correcting or checking your phone.' },

  // ---- At work or school ----
  { id: 'work-01', setting: 'work', text: 'Learn the name of someone you see every day but have never really talked to.' },
  { id: 'work-02', setting: 'work', text: 'Send a colleague a specific thank-you for something they did that no one else noticed.' },
  { id: 'work-03', setting: 'work', text: 'Give someone credit out loud, in front of others, for their part in a good result.' },
  { id: 'work-04', setting: 'work', text: 'Offer to help someone who looks swamped with one small, concrete task.' },
  { id: 'work-05', setting: 'work', text: 'Invite someone who usually eats alone to have lunch or a break with you.' },
  { id: 'work-06', setting: 'work', text: 'When gossip starts, quietly change the subject or say something kind about the person.' },
  { id: 'work-07', setting: 'work', text: 'Thank the cleaner, receptionist or security guard by name this week.' },
  { id: 'work-08', setting: 'work', text: 'Pray silently for each person in your next meeting as it begins.' },
  { id: 'work-09', setting: 'work', text: 'Ask a colleague who has been going through something hard how they’re doing, and really listen.' },
  { id: 'work-10', setting: 'work', text: 'Bring in a homemade or simple treat to share with your team or class.' },

  // ---- On your street ----
  { id: 'street-01', setting: 'street', text: 'Bring a meal to someone who’s just had a baby, an illness or a loss.' },
  { id: 'street-02', setting: 'street', text: 'Introduce yourself to a neighbor you’ve never properly met.' },
  { id: 'street-03', setting: 'street', text: 'Knock on the door of an older or housebound neighbor and ask if they need anything from the store.' },
  { id: 'street-04', setting: 'street', text: 'Take in a neighbor’s trash cans, packages or mail while they’re away or busy.' },
  { id: 'street-05', setting: 'street', text: 'Pick up litter on your street for ten minutes and pray for the homes you pass.' },
  { id: 'street-06', setting: 'street', text: 'Write a short note of welcome to someone who has just moved in nearby.' },
  { id: 'street-07', setting: 'street', text: 'Stop and have a real conversation with someone you usually just wave to.' },
  { id: 'street-08', setting: 'street', text: 'Offer to watch a neighbor’s pet, water their plants or shovel their walk.' },
  { id: 'street-09', setting: 'street', text: 'Share extra vegetables, baking or leftovers with the household next door.' },
  { id: 'street-10', setting: 'street', text: 'Learn the name of someone who serves you regularly, like a cashier or driver, and use it.' },

  // ---- At church ----
  { id: 'church-01', setting: 'church', text: 'Sit with someone who is on their own, and stay to talk afterward.' },
  { id: 'church-02', setting: 'church', text: 'Welcome a newcomer by name and introduce them to one other person.' },
  { id: 'church-03', setting: 'church', text: 'Send a note of encouragement to your pastor or a volunteer who serves quietly.' },
  { id: 'church-04', setting: 'church', text: 'Reach out to someone who hasn’t been around for a while, just to say you’ve missed them.' },
  { id: 'church-05', setting: 'church', text: 'Offer a ride to someone who finds it hard to get to church.' },
  { id: 'church-06', setting: 'church', text: 'Help stack chairs, wash cups or tidy up after the service without being asked.' },
  { id: 'church-07', setting: 'church', text: 'Ask someone how you can pray for them, and message them midweek to say you have been.' },
  { id: 'church-08', setting: 'church', text: 'Spend time with someone from a different generation: an older saint, or a teenager.' },
  { id: 'church-09', setting: 'church', text: 'Visit or call someone from church who is sick, grieving or in the hospital.' },
  { id: 'church-10', setting: 'church', text: 'Offer to babysit for a couple with young children so they can have an evening off.' },

  // ---- Someone hard to love ----
  { id: 'hard-01', setting: 'hard', text: 'Pray for them by name every day this week, asking God to bless them.' },
  { id: 'hard-02', setting: 'hard', text: 'Say something kind or fair about them when they’re not there to hear it.' },
  { id: 'hard-03', setting: 'hard', text: 'Ask God to show you one thing about them He loves, and thank Him for it.' },
  { id: 'hard-04', setting: 'hard', text: 'Greet them warmly the next time you see them, even if they don’t return it.' },
  { id: 'hard-05', setting: 'hard', text: 'Listen to their side of a disagreement all the way through before you answer.' },
  { id: 'hard-06', setting: 'hard', text: 'Let go of one small grievance against them, and tell God you’re choosing to release it.' },
  { id: 'hard-07', setting: 'hard', text: 'Notice something they do well and tell them so, honestly.' },
  { id: 'hard-08', setting: 'hard', text: 'Own your part in a past conflict with a short, sincere apology, without asking for one back.' },
  { id: 'hard-09', setting: 'hard', text: 'Hold back the sharp reply or the eye-roll once this week, and pray for them instead.' },
  { id: 'hard-10', setting: 'hard', text: 'If they have harmed you, love them from a safe distance: pray for them without putting yourself back in harm’s way.' },
];
