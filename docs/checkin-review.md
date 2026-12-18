# Daily check-in: prayers to review

**Approved 2026-12-17.** Live for everyone.

The daily check-in is live. The two questions, their words and meanings, and how the day adapts are all in `src/lib/checkin/checkin.ts`. Only the **short prayers** on Home's Today card wait for your review. Until then the card shows everything except the prayer. Preview them with `?drafts=1`.

**To approve:** tick the boxes, or tell Claude "approved" with any changes. Claude then sets `PRAYERS_REVIEWED = true`.

**Which prayer shows:**
- If they feel close to God and settled, the prayer for their heart.
- Otherwise, the prayer for where they are with God.

## For their heart

- [x] **Stormy** (anxious, overwhelmed, angry…): God, my heart is racing. Quiet me with Your presence. I give You what I can’t control. Be my peace today. Amen.
- [x] **Rainy** (sad, tired, lonely…): God, I feel heavy today. Thank You that You are near to the brokenhearted. Hold me, and help me take the next small step. Amen.
- [x] **Bright** (joyful, hopeful, grateful…): God, thank You for the good in this day. Let my joy point back to You, and help me share it. Amen.
- [x] **Still water** (peaceful, content, rested…): God, thank You for this quiet. Meet me in it, and help me know You more today. Amen.

## For where they are with God

- [x] **Close and settled** (loved, trusting, in awe…): God, thank You for Your love. I want to stay close to You today. Amen.
- [x] **Close and wrestling** (longing, seeking, convicted…): God, I’m working something out with You. Thank You that I can bring You my questions. Lead me into what is true. Amen.
- [x] **Far and settled** (quiet, dry, going through the motions…): God, faith feels quiet right now. Thank You that You are faithful even when I don’t feel it. Keep me close. Amen.
- [x] **Far and wrestling** (distant, doubting, hurt, angry at God…): God, You feel far away, and I’m not sure what I think. I’m bringing that to You honestly. Please meet me here. Amen.
