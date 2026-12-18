// ============ Living whole: Forgiveness and reconciliation ============
//
// DRAFT: hand-written, for review (docs/wholeness-review.md). Scripture is the Berean Standard Bible,
// quoted word for word.
//
// Two parts. "Forgiving" is inward and always possible: it never depends on the other person.
// "Reconciling" is relational and only when it is safe and possible, so it is screened first.

import type { Journey } from '../types';

export const FORGIVENESS: Journey = {
  id: 'forgiveness',
  area: 'relationships',
  name: 'Forgiveness and reconciliation',
  description: 'Forgive as the Lord forgave you, and, where it is safe and possible, seek peace.',
  intro:
    'Forgiveness starts with God, not with the person who hurt you. He forgave you first, fully and at great cost, and every step in this journey begins there. The first part, Forgiving, is between you and God: it is always possible, because it does not depend on anyone else. The second part, Reconciling, is about the relationship itself, and only when it is safe and wise. Go slowly. Some days may take more than one sitting, and that is fine.',
  minutesPerDay: 10,
  closing:
    'You have walked a hard road with God. Forgiveness is rarely finished in one go, so come back to these days whenever the hurt returns. He who forgave you is with you still, and He is making you whole. “Bear with one another and forgive any complaint you may have against someone else. Forgive as the Lord forgave you.” Colossians 3:13',
  parts: [
    {
      id: 'forgiving',
      name: 'Forgiving',
      intro:
        'Seven days of forgiving from the heart: starting with God’s mercy to you, naming the hurt honestly, understanding what forgiveness is and is not, handing justice to God, and praying a prayer of release. This part is between you and God, so it is always possible, whether or not the other person is sorry, alive, or reachable. If the hurt is abuse, please hear this clearly: you are not being asked to return to danger, to stay silent, or to trust someone who is unsafe. Forgiving them and keeping yourself safe go together.',
      days: [
        {
          title: 'Forgiven first',
          teaching:
            'Every Christian word about forgiveness begins with God. Before you were asked to forgive anyone, you were forgiven. “While we were still sinners, Christ died for us” (Romans 5:8). God did not wait for you to deserve it, and He did not pretend your sin did not matter. He took it seriously enough to carry it Himself.\n\nThat is why Paul writes, “Forgive as the Lord forgave you” (Colossians 3:13). The “as” matters. Our forgiveness is not a technique for feeling better; it is the overflow of what we have received. We forgive because we have been forgiven, and we forgive in the same direction: from the one who was wronged toward the one who did wrong.\n\nJesus told a story about this (Matthew 18:21–35). A servant is forgiven a debt so large he could never repay it, then goes out and throttles a fellow servant over a small one. The master asks, “Shouldn’t you have had mercy on your fellow servant, just as I had on you?” (Matthew 18:33). The story does not say the second debt was nothing. A hundred denarii was real money. It says the first debt changes how we hold the second.\n\nThe ending of the parable is sobering, and Christians have read it in slightly different ways. Most agree that Jesus is not teaching that we earn God’s forgiveness by forgiving others. Rather, a heart that has truly received mercy will, over time, become merciful, and a settled refusal to forgive shows that mercy has not yet sunk in. So start here, today, not with the person who hurt you, but with the God who forgave you.',
          passage: {
            text: 'Bear with one another and forgive any complaint you may have against someone else. Forgive as the Lord forgave you.',
            reference: 'Colossians 3:13',
          },
          steps: [
            {
              id: 'parable',
              kind: 'read',
              title: 'The parable',
              prompt: 'Read the story slowly. Notice the size of the first debt.',
              body: 'Then Peter came to Jesus and asked, “Lord, how many times shall I forgive my brother who sins against me? Up to seven times?” Jesus answered, “I tell you, not just seven times, but seventy-seven times! Because of this, the kingdom of heaven is like a king who wanted to settle accounts with his servants. As he began the settlements, a debtor owing ten thousand talents was brought to him. Since the man was unable to pay, the master ordered that he be sold to pay his debt, along with his wife and children and everything he owned. Then the servant fell on his knees before him. ‘Have patience with me,’ he begged, ‘and I will pay back everything.’ His master had compassion on him, forgave his debt, and released him. But when that servant went out, he found one of his fellow servants who owed him a hundred denarii. He grabbed him and began to choke him, saying, ‘Pay back what you owe me!’ So his fellow servant fell down and begged him, ‘Have patience with me, and I will pay you back.’ But he refused. Instead, he went and had the man thrown into prison until he could pay his debt. When his fellow servants saw what had happened, they were greatly distressed, and they went and recounted all of this to their master. Then the master summoned him and said, ‘You wicked servant! I forgave all your debt because you begged me. Shouldn’t you have had mercy on your fellow servant, just as I had on you?’ In anger his master turned him over to the jailers to be tortured, until he should repay all that he owed. That is how My heavenly Father will treat each of you unless you forgive your brother from your heart.” (Matthew 18:21–35)',
            },
            {
              id: 'forgiven',
              kind: 'write',
              title: 'What you have been forgiven',
              prompt: 'What has God forgiven you? Thank Him for it.',
              hint: 'You don’t need to list everything. Name what comes to mind, and let His mercy be bigger than it.',
              placeholder: 'Lord, You forgave me for…',
              verse: {
                text: 'As far as the east is from the west, so far has He removed our transgressions from us.',
                reference: 'Psalm 103:12',
              },
            },
          ],
          action: 'Once today, when you notice the hurt, say quietly: “I have been forgiven much.”',
        },
        {
          title: 'Naming the hurt',
          teaching:
            'You cannot forgive what you will not admit happened. Some of us rush to “it’s fine” because the hurt feels too big, or because we think being a good Christian means not being upset. But forgiveness is not pretending. It begins with telling the truth about what was done and what it cost you.\n\nScripture gives us words for this. The psalms are full of lament: honest, raw prayer that brings pain and anger straight to God. “How long, O LORD?” David prays (Psalm 13:1). He does not tidy up his feelings before he comes. He pours them out, and that is exactly what God invites: “Trust in Him at all times, O people; pour out your hearts before Him. God is our refuge” (Psalm 62:8).\n\nLament is not a lack of faith. It is faith talking. You bring the hurt to God because you believe He is listening and He cares. “The LORD is near to the brokenhearted” (Psalm 34:18). Today, be specific. Name what happened, what it took from you, and how it still affects you. You are not accusing; you are telling God the truth, which He already knows and can hold.',
          passage: {
            text: 'How long, O LORD? Will You forget me forever? How long will You hide Your face from me? How long must I wrestle in my soul, with sorrow in my heart each day? How long will my enemy dominate me?',
            reference: 'Psalm 13:1–2',
          },
          steps: [
            {
              id: 'what-happened',
              kind: 'write',
              title: 'What happened',
              prompt: 'Tell God what happened, and what it cost you.',
              hint: 'Be honest. Anger, grief and confusion are all welcome here. This stays between you and Him.',
              placeholder: 'Lord, what happened was…',
              verse: {
                text: 'Trust in Him at all times, O people; pour out your hearts before Him. God is our refuge.',
                reference: 'Psalm 62:8',
              },
            },
            {
              id: 'still',
              kind: 'pause',
              title: 'Let Him hold it',
              prompt: 'Stay quiet for a moment. He has heard every word.',
              hint: 'The LORD is near to the brokenhearted.',
              seconds: 40,
            },
          ],
        },
        {
          title: 'What forgiveness is, and isn’t',
          teaching:
            'Many people resist forgiving because they have been told it means something it does not. So it helps to be clear.\n\n**Forgiveness is not saying it didn’t matter.** God never forgives by shrugging. He names sin as sin, and then He forgives it. You can forgive and still say, “That was wrong, and it hurt me.”\n\n**Forgiveness is not trusting again straight away.** Forgiveness is given; trust is rebuilt, slowly, by changed behavior over time. You can forgive someone today and still be wise about what you share with them tomorrow.\n\n**Forgiveness is not reconciling with someone unsafe.** Reconciliation takes two people and needs real repentance and safety. Forgiveness takes only you and God. If someone has abused you, forgiving them never means going back.\n\n**Forgiveness is not a feeling.** It is a decision to release the debt, to stop demanding that they pay you back, and to hand them to God. The feelings often follow later, sometimes much later. If the hurt flares up again, that does not mean you failed; it means you forgive again.\n\nSo what is it? Forgiveness is letting go of your right to get even, and entrusting the person and the wrong to God. It is cancelling a debt that was truly owed. Christians differ a little on the details: some distinguish an inner letting go, which we always owe, from a spoken forgiveness that waits for the other person to repent (Luke 17:3). Either way, the heart work of releasing them to God is always open to you, and it is the work of this week.',
          passage: {
            text: 'Be kind and tenderhearted to one another, forgiving each other just as in Christ God forgave you.',
            reference: 'Ephesians 4:32',
          },
          steps: [
            {
              id: 'misunderstanding',
              kind: 'write',
              title: 'What has held you back',
              prompt: 'Which of these mistaken ideas about forgiveness has made it harder for you?',
              hint: 'That it means it didn’t matter, that you must trust them again, that you must go back, or that you must feel it first.',
              placeholder: 'I thought forgiving meant…',
            },
            {
              id: 'clearer',
              kind: 'write',
              title: 'What it means here',
              prompt: 'In this situation, what would forgiving look like, and what would it not require?',
              placeholder: 'Forgiving here would mean… It would not mean…',
            },
          ],
        },
        {
          title: 'Handing justice to God',
          teaching:
            'One of the deepest reasons we hold on to a hurt is that letting go feels like letting them get away with it. If I forgive, who will make it right?\n\nScripture’s answer is: God will. Forgiveness is not the denial of justice; it is handing justice to the One who does it perfectly. “Do not avenge yourselves, beloved, but leave room for God’s wrath” (Romans 12:19). You are not saying the wrong doesn’t deserve consequences. You are saying you are not the one who will deliver them. That is a relief, because you were never meant to carry the weight of being judge.\n\nJesus Himself lived this way. “When they heaped abuse on Him, He did not retaliate; when He suffered, He made no threats, but entrusted Himself to Him who judges justly” (1 Peter 2:23). He did not pretend the cross was fair. He trusted the Father with it.\n\nHanding justice to God does not mean you can never report a crime or seek protection. Paul goes on in the next chapter to say that governing authorities are servants of God for good (Romans 13:4). Seeking proper justice and safety is not revenge. What Romans 12 forbids is personal payback: the plotting, the punishing, the replaying of what you wish you could do to them. That you can lay down.',
          passage: {
            text: 'Do not repay anyone evil for evil. Carefully consider what is right in the eyes of everybody. If it is possible on your part, live at peace with everyone. Do not avenge yourselves, beloved, but leave room for God’s wrath. For it is written: “Vengeance is Mine; I will repay, says the Lord.” On the contrary, “If your enemy is hungry, feed him; if he is thirsty, give him a drink. For in so doing, you will heap burning coals on his head.” Do not be overcome by evil, but overcome evil with good.',
            reference: 'Romans 12:17–21',
          },
          steps: [
            {
              id: 'payback',
              kind: 'write',
              title: 'What you want to happen',
              prompt: 'Be honest: what do you want to happen to them? Tell God.',
              hint: 'He can handle it. Saying it to Him is the first step in letting Him carry it.',
              placeholder: 'Part of me wants…',
            },
            {
              id: 'entrust',
              kind: 'write',
              title: 'Entrusting it',
              prompt: 'Now hand it over. Tell God you are leaving the justice with Him.',
              placeholder: 'Lord, You judge justly. I leave this with You…',
              verse: {
                text: 'When they heaped abuse on Him, He did not retaliate; when He suffered, He made no threats, but entrusted Himself to Him who judges justly.',
                reference: '1 Peter 2:23',
              },
            },
          ],
        },
        {
          title: 'A prayer of release',
          teaching:
            'Today you will pray a prayer of release. It may feel like a big step, or it may feel strangely small. Either is fine. Forgiveness is often a decision made before the heart catches up.\n\nJesus taught us to pray, “And forgive us our debts, as we also have forgiven our debtors” (Matthew 6:12). He put our need for mercy and our giving of mercy in the same breath. When you forgive, you are standing beside the person who hurt you, both of you needing grace, and choosing not to hold against them what God does not hold against you.\n\nYou may need to pray this more than once. Peter asked if seven times was enough, and Jesus answered, “not just seven times, but seventy-seven times!” (Matthew 18:22). That applies to the same hurt as much as to new ones. When the memory returns, and it may, you have not undone your forgiveness. You simply bring it back to God and release it again. Over time, the grip loosens.\n\nIf you cannot pray this honestly yet, that is all right. Pray what you can: “Lord, I am not ready, but I want to be willing. Make me willing.” God honors that too.',
          passage: {
            text: 'And forgive us our debts, as we also have forgiven our debtors.',
            reference: 'Matthew 6:12',
          },
          steps: [
            {
              id: 'prayer',
              kind: 'read',
              title: 'Pray it slowly',
              prompt: 'Pray these words aloud or in your heart. Put their name where it fits.',
              body: 'Father, You have forgiven me more than I can count. You know what was done to me, and You know how much it hurt. I will not pretend it didn’t matter. But today I choose to release this person into Your hands. I let go of my right to get even. I cancel the debt, as You cancelled mine. I leave the justice with You, because You judge rightly and I do not have to. Where this hurt still lives in me, heal it. When it comes back, help me release it again. In Jesus’ name. Amen.',
            },
            {
              id: 'release',
              kind: 'write',
              title: 'In your own words',
              prompt: 'Add anything you want to say to God in your own words.',
              hint: 'If you are not ready, tell Him that instead, and ask Him to make you willing.',
              placeholder: 'Lord, I release…',
            },
          ],
          action: 'If the hurt comes back today, pray one line: “Lord, I release them to You again.”',
        },
        {
          title: 'Praying for them',
          teaching:
            'Jesus said something that still stops us in our tracks: “Love your enemies and pray for those who persecute you” (Matthew 5:44). On the cross, He did it: “Father, forgive them, for they do not know what they are doing” (Luke 23:34).\n\nPraying for someone who hurt you is not the same as approving of them, or excusing them, or wanting them back in your life. It is asking God to do them good: to bring them to repentance, to heal whatever is broken in them, to show them mercy. It is one of the clearest signs that forgiveness is taking root, and it often changes the one who prays more than anyone else.\n\nThis is a step to take if and when you can. If today you cannot pray for them without your stomach turning, you can start smaller: “Lord, I can’t pray for them yet. Please do it for me, and help me get there.” The Spirit helps us in our weakness. Some people find they can only pray a single sentence for months before more comes. That is still obedience.',
          passage: {
            text: 'But I tell you, love your enemies and pray for those who persecute you,',
            reference: 'Matthew 5:44',
          },
          steps: [
            {
              id: 'quiet',
              kind: 'pause',
              title: 'Before you pray',
              prompt: 'Be still with God for a moment before you bring them to Him.',
              seconds: 30,
            },
            {
              id: 'for-them',
              kind: 'write',
              title: 'A prayer for them',
              prompt: 'If you can, ask God for something good for them.',
              hint: 'Repentance, healing, mercy, peace. Even one sentence is enough. If you can’t yet, tell Him so.',
              placeholder: 'Lord, I ask You to…',
              verse: {
                text: 'Father, forgive them, for they do not know what they are doing.',
                reference: 'Luke 23:34',
              },
            },
          ],
        },
        {
          title: 'What now',
          teaching:
            'You have done real work this week. You started with God’s mercy, told Him the truth about what happened, learned what forgiveness does and doesn’t ask, handed justice to Him, prayed a prayer of release, and perhaps prayed for the person who hurt you. Whatever you feel today, this was obedience, and it counts.\n\nForgiveness is usually a path more than a moment. The writer of Hebrews warns us to see that “no root of bitterness springs up to cause trouble and defile many” (Hebrews 12:15). Roots grow back if they are left, so keep tending. When the hurt returns, go back to the prayer of release.\n\nNow there is a question to ask: is there anything more to do in the relationship? Sometimes the answer is no. The person may be unsafe, unreachable, unrepentant, or no longer living, and the forgiving you have done with God is complete in itself. Sometimes the answer is yes, and God may be inviting you toward peace. The next part of this journey, Reconciling, is for that. It begins with a few safety questions, because reconciliation is only right when it is safe. Either way, you are not finished with God, and He is not finished with you.',
          passage: {
            text: 'See to it that no one falls short of the grace of God, and that no root of bitterness springs up to cause trouble and defile many.',
            reference: 'Hebrews 12:15',
          },
          steps: [
            {
              id: 'changed',
              kind: 'write',
              title: 'Looking back',
              prompt: 'What has changed in you this week, even a little?',
              placeholder: 'This week I noticed…',
            },
            {
              id: 'next',
              kind: 'write',
              title: 'What next',
              prompt: 'Is there anything more God may be asking of you in this relationship, or is this where it rests for now?',
              hint: 'There is no wrong answer. Ask Him, and write what you sense.',
              placeholder: 'I think the next step is…',
            },
          ],
        },
      ],
    },
    {
      id: 'reconciling',
      name: 'Reconciling',
      intro:
        '“If it is possible on your part, live at peace with everyone” (Romans 12:18). Notice the two conditions: if it is possible, and on your part. You can only do your share, and sometimes peace is not possible at all. These three days are for when it is safe and wise to seek peace with someone: deciding whether to try, preparing a conversation, and bringing it all to God afterward, however it went.',
      safety: {
        title: 'Before you begin',
        intro:
          'Reconciliation is only right when it is safe. Please answer these honestly. They are just for you; nobody else sees them.',
        questions: [
          'Has this person abused you physically, sexually, emotionally, spiritually or financially?',
          'Would contacting this person put you, or anyone else, in danger?',
          'Has a court or a professional (such as a counselor, social worker or the police) told you to avoid contact with this person?',
        ],
        redirect: {
          message:
            'Thank you for answering honestly. Forgiveness never requires you to go back to someone who harms you, and God does not ask you to put yourself in danger. The forgiving you have done in Part 1 is complete obedience: it is between you and God, and it does not depend on any meeting or conversation. Please keep yourself safe, and let others help you carry this. You are not alone, and you are not failing by staying away.',
          resources: [
            'Emergency services, if you are in danger now',
            'A domestic abuse helpline in your country',
            'A trusted pastor or Christian counselor',
            'A doctor or a licensed counselor or therapist',
            'A trusted friend or family member who can help you stay safe',
          ],
        },
      },
      days: [
        {
          title: 'Is it possible, and is it wise?',
          teaching:
            'Reconciliation is close to the heart of God. “All this is from God, who reconciled us to Himself through Christ and gave us the ministry of reconciliation” (2 Corinthians 5:18). Jesus cared about it so much that He told people to leave their offering at the altar and go make peace first (Matthew 5:23–24). And when someone sins against us, He says to go to them privately, not to gossip or stew (Matthew 18:15).\n\nBut Paul’s wording in Romans 12:18 is careful: “If it is possible on your part.” You are responsible for your part, not theirs. You can offer peace; you cannot make someone receive it. And some reconciliation is not possible, or not yet: if the other person denies what happened, shows no sign of change, or would use renewed contact to hurt you again.\n\nIt also helps to know what you are hoping for. Reconciliation is not always a return to how things were. Sometimes it is a full restoration of closeness. Sometimes it is a peaceful, honest, more distant relationship. Sometimes it is a single conversation that clears the air. Ask God which, if any, He may be leading you toward, and talk it over with someone wise who knows you both, if you can.',
          passage: {
            text: 'If it is possible on your part, live at peace with everyone.',
            reference: 'Romans 12:18',
          },
          steps: [
            {
              id: 'possible',
              kind: 'write',
              title: 'Is it possible?',
              prompt: 'Is peace with this person possible right now? What makes you think so, or not?',
              hint: 'Think about their attitude, any signs of change, and whether contact would be safe and healthy.',
              placeholder: 'I think…',
            },
            {
              id: 'hope',
              kind: 'write',
              title: 'What you hope for',
              prompt: 'If you sought peace, what would you hope for? What would be enough?',
              placeholder: 'I would hope for…',
              verse: {
                text: 'All this is from God, who reconciled us to Himself through Christ and gave us the ministry of reconciliation:',
                reference: '2 Corinthians 5:18',
              },
            },
          ],
          action: 'If you are unsure, talk it over with a wise friend, pastor or counselor before you reach out.',
        },
        {
          title: 'Preparing a conversation',
          teaching:
            'If you have decided to seek peace, it helps to prepare. Not a script to win an argument, but a clear and humble sense of what you want to say. “Speaking the truth in love” (Ephesians 4:15) needs both halves: truth without love wounds, and love without truth avoids the real issue.\n\nStart with your own part. Jesus said to take the beam out of your own eye first (Matthew 7:5). Even if most of the wrong was theirs, is there anything you need to own? A harsh word, a silence, an assumption? Owning your part honestly, without overstating it, often opens the door.\n\nThen think about what to say about their part. Keep it specific and short: what happened and how it affected you, rather than a list of everything wrong with them. Then decide what you are asking for: an apology, a change, a fresh start, or simply to be heard. Asking clearly is kinder than hoping they will guess.\n\nFinally, choose a good time and place, somewhere private and calm (Matthew 18:15). “A gentle answer turns away wrath, but a harsh word stirs up anger” (Proverbs 15:1). You may want to practice the conversation out loud first. You can do that with Sophia, the app’s guide, who can help you find words and play the other side gently, or with a trusted friend. And pray before you go: the outcome is God’s, not yours.',
          passage: {
            text: 'Instead, speaking the truth in love, we will in all things grow up into Christ Himself, who is the head.',
            reference: 'Ephesians 4:15',
          },
          steps: [
            {
              id: 'own',
              kind: 'write',
              title: 'What to own',
              prompt: 'Is there anything you need to own or apologize for?',
              hint: 'Be honest, but don’t take on what isn’t yours.',
              placeholder: 'I need to own…',
              verse: {
                text: 'Search me, O God, and know my heart; test me and know my concerns. See if there is any offensive way in me; lead me in the way everlasting.',
                reference: 'Psalm 139:23–24',
              },
            },
            {
              id: 'say',
              kind: 'write',
              title: 'What to say',
              prompt: 'In a few sentences, what happened and how did it affect you?',
              hint: 'Specific and short. “When…, I felt…”',
              placeholder: 'When you…, I…',
            },
            {
              id: 'ask',
              kind: 'write',
              title: 'What to ask for',
              prompt: 'What are you asking for? And what will you leave with God if they can’t give it?',
              placeholder: 'I’d like to ask…',
            },
          ],
          action: 'If it would help, practice the conversation out loud with Sophia or a trusted friend before you have it.',
        },
        {
          title: 'After the conversation',
          teaching:
            'However it went, bring it to God. If it went well, thank Him: something has been mended that only He could mend. If it went badly, or partly, or not at all because they would not talk, that is not the end of your obedience. You did your part. “If it is possible on your part” means there will be times when it was not possible, and the failure was not yours.\n\nIt is normal to feel stirred up afterward: relief, disappointment, old hurt reopened, or a strange mix of all of them. Don’t judge those feelings; bring them to God as you did in the first week. “Cast your burden upon the LORD and He will sustain you” (Psalm 55:22).\n\nIf the conversation reopened the hurt, go back to the prayer of release. Forgiveness may need renewing. If they asked for your forgiveness, remember that trust can still be rebuilt slowly. And if the door is closed for now, you can keep praying for them and leave it open from your side. God is still the One who reconciles, and His timing is often longer than ours.',
          passage: {
            text: 'Cast your burden upon the LORD and He will sustain you; He will never let the righteous be shaken.',
            reference: 'Psalm 55:22',
          },
          steps: [
            {
              id: 'how',
              kind: 'write',
              title: 'How it went',
              prompt: 'What happened? Tell God honestly how it went, and how you feel now.',
              placeholder: 'Lord, it went…',
            },
            {
              id: 'leave',
              kind: 'write',
              title: 'What you leave with Him',
              prompt: 'What is yours to do next, and what will you leave with God?',
              placeholder: 'Next I will… I leave with You…',
            },
            {
              id: 'rest',
              kind: 'pause',
              title: 'Rest',
              prompt: 'Breathe. You did your part. The rest is His.',
              seconds: 30,
            },
          ],
        },
      ],
    },
  ],
};
