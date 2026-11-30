/**
 * The ready-made Google Apps Script shown to a group admin after creating a bot.
 * Pure text, so it is tested on its own and pasted as is: no setup beyond the three constants.
 */
export function buildBotScript({
    botName,
    apiUrl,
    token,
    chatId,
}: {
    botName: string;
    apiUrl: string;
    token: string;
    chatId: number;
}): string {
    // Any line terminator (U+2028/2029 included) would end the comment and let a bot name inject code.
    const safeName = botName.replace(/[\p{Cc}\u2028\u2029]+/gu, ' ');

    return `// Bot "${safeName}" - posts into the group from Google Apps Script.
// 1. Paste this whole script into script.google.com (New project).
// 2. Run testMessage() once and allow the permissions it asks for.
// 3. From your own code call sendMessage('text') or sendImage(blob, 'caption').

const BOT_API = ${JSON.stringify(apiUrl)};
const BOT_TOKEN = ${JSON.stringify(token)}; // keep this secret
const CHAT_ID = ${chatId}; // the group's id

/** Sends a text message to the group. */
function sendMessage(text) {
  return callBot_('sendMessage', { chat_id: CHAT_ID, text: text });
}

/** Sends an image or any file (up to 20 MB). \`blob\` is e.g. DriveApp.getFileById(id).getBlob(). */
function sendImage(blob, caption) {
  return callBot_('sendFile', { chat_id: CHAT_ID, caption: caption || '', file: blob });
}

/** Run this once to check the bot works. */
function testMessage() {
  sendMessage('Hello from Google Apps Script! ' + new Date());
}

function callBot_(method, payload) {
  const response = UrlFetchApp.fetch(BOT_API + '/' + method, {
    method: 'post',
    headers: { Authorization: 'Bearer ' + BOT_TOKEN, Accept: 'application/json' },
    payload: payload,
    muteHttpExceptions: true,
  });

  if (response.getResponseCode() !== 201) {
    throw new Error('Bot error ' + response.getResponseCode() + ': ' + response.getContentText().substring(0, 300));
  }

  return JSON.parse(response.getContentText()).data.message;
}
`;
}
