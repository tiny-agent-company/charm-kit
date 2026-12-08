// The message that sets Muse up to build Charm widgets itself, in its own workspace.
// Muse runs Node and git there, so the kit needs no computer, server or tunnel of yours.

export const KIT_REPO = 'https://github.com/tiny-agent-company/charm-kit.git';

export function museMessage({ repo = KIT_REPO } = {}) {
  const kit = '~/workspace/charm-kit';
  const widget = '~/workspace/widgets/NAME.html';
  return [
    'Set yourself up to build widgets for my Charm with Charm Kit. Be quick and quiet.',
    '1. Run: rm -rf ' + kit + ' && git clone --depth 1 --filter=blob:none --sparse ' + repo + ' ' + kit +
      ' && cd ' + kit + ' && git sparse-checkout set bin lib kit skills examples',
    '2. Save this as a lasting rule in your brain: Whenever you show me HTML with widget.create_html_widget, and whenever I ask' +
      ' for something to see or use on my Charm (a widget, a timer, a countdown, a glance, a list), and whenever your answer on my Charm shows anything on its screen, even for a question such as what is on my network, however I word it,' +
      ' by voice on the Charm or typed in the app, write it as ' + widget +
      ' following ' + kit + '/AGENTS.md. Run node ' + kit + '/bin/charm-kit.mjs build ' + widget +
      ' and fix what it reports until it builds. Then call widget.create_html_widget with the line it prints as html,' +
      ' exactly as printed, a short name as display_text, one sentence saying what it shows as fallback_text,' +
      ' and present_now true. On a voice turn, call widget.create_html_widget in that same turn before you answer, also when the widget already exists: show it again, never just say it is up or running. Then say one short line about what it shows, never that you are showing it. To change a widget, edit its file and show it again the same way. Before you show a widget you made earlier, bring it up to the current AGENTS.md and skills first.' +
      ' Never take screenshots or look for a browser: build is the check.',
    '3. When both are done, answer in one line.',
  ].join('\n');
}
