import { noticeWriting } from '@/lib/constellation/notice';
// ============ What happens around a study session ============
//
// Shared by the Study page and the guided study in the Bible's study pane,
// so both finish a study, ask Sophia for a hint, and brief her the same way.

import { addPortraitEntry } from '@/lib/portraits';
import { logActivity } from '@/lib/activityLog';
import { lightPassage } from '@/lib/constellation/light';
import { fillTemplate, getMethod, type StudyStep } from './methods';
import { passageLabel, saveSession, saveSessionToJournal, type StudySession } from './sessions';

/** Finish a study: save it to the journal, add its God answer to Portraits, log it. Returns the finished session. */
export function finishSession(session: StudySession): StudySession {
  const completedAt = new Date().toISOString();
  let finished: StudySession = { ...session, status: 'complete', completedAt };
  const journalEntryId = saveSessionToJournal(finished);
  finished = { ...finished, journalEntryId };
  // Portraits of God: the reveals-god answer + chosen attributes (once)
  const godStep = getMethod(session.methodId)?.steps.find(s => s.kind === 'reveals-god');
  const godAnswer = godStep ? session.answers[godStep.id] : '';
  if (godAnswer?.trim() && session.attributeIds.length && session.status !== 'complete') {
    addPortraitEntry({
      attributeIds: session.attributeIds,
      text: godAnswer,
      reference: session.verse ? `${passageLabel(session.passage)}:${session.verse.number}` : passageLabel(session.passage),
      source: 'study',
    });
  }
  saveSession(finished);
  // A finished study lights its passage's stars (the God answer's attributes light through Portraits of God)
  lightPassage(session.passage.book, session.passage.chapter, 'study', { refId: `study:${session.id}`, label: `${getMethod(session.methodId)?.name ?? 'Study'} · ${passageLabel(session.passage)}` });
  // What they wrote in the study, read for what it reaches toward (with their permission)
  const written = Object.values(session.answers).filter(a => a?.trim()).join('\n\n');
  if (written) noticeWriting(written, { source: 'study', label: `${getMethod(session.methodId)?.name ?? 'Study'} · ${passageLabel(session.passage)} (what you wrote)`, refId: `study-writing:${session.id}` });
  logActivity({
    type: 'study',
    label: `${getMethod(session.methodId)?.name ?? 'Study'} · ${session.person ? `${session.person} · ` : ''}${passageLabel(session.passage)}`,
    refId: `study:${session.id}`,
  });
  return finished;
}

/** What to ask Sophia when someone wants help on a step (a hint, not the answer) */
export function studyHintPrompt(session: StudySession, step: StudyStep): string {
  const method = getMethod(session.methodId);
  const label = passageLabel(session.passage);
  const vars = { person: session.person, word: session.word, passage: label };
  if (step.kind === 'word-original') {
    return session.original
      ? `I'm doing a word study of “${session.word}” in ${label} — the original word is ${session.original.word} (${session.original.translit}). What does it mean, how is it used elsewhere in Scripture, and what does it show about God?`
      : `I'm doing a word study of “${session.word}” in ${label}. What is the original Hebrew or Greek word behind it, and what does it mean? Please mention if translations differ.`;
  }
  return `I'm doing a ${method?.name ?? ''} study of ${label}${session.person ? ` focused on ${session.person}` : ''}. I'm on the “${step.title}” step: “${fillTemplate(step.prompt, vars)}” Please don't give me the answer — help me with a guiding question or a hint so I can see it in the text myself.`;
}

/** Background for Sophia while a study is open beside her */
export function studyContext(session: StudySession): string {
  const method = getMethod(session.methodId);
  if (!method) return '';
  const label = passageLabel(session.passage);
  const vars = { person: session.person, word: session.word, passage: label };
  const step = method.steps[session.stepIndex];
  const answers = method.steps
    .map(s => (session.answers[s.id]?.trim() ? `- ${s.title}: ${session.answers[s.id].trim()}` : ''))
    .filter(Boolean);
  return [
    `The user is doing a guided ${method.name} study of ${label} in the Bible reader${session.person ? `, focused on ${session.person}` : ''}.`,
    session.status === 'complete'
      ? 'They have finished it.'
      : step
        ? `They're on step ${session.stepIndex + 1} of ${method.steps.length}, “${step.title}”: ${fillTemplate(step.prompt, vars)}`
        : '',
    session.verse ? `Their chosen verse: ${label}:${session.verse.number} “${session.verse.text}”.` : '',
    session.word ? `Their chosen word: “${session.word}”${session.original ? ` (${session.original.word}, ${session.original.translit})` : ''}.` : '',
    answers.length ? `What they've written so far:\n${answers.join('\n')}` : '',
    "Help them see it in the text themselves: ask guiding questions and give hints rather than writing their answers for them. Keep God at the center.",
  ]
    .filter(Boolean)
    .join('\n\n');
}
