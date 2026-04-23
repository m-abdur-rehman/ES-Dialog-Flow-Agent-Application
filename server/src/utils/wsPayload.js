const { MESSAGE_TYPE } = require('../websocket/constants');

function errorPayload(text) {
  return { type: MESSAGE_TYPE.ERROR, payload: { text } };
}

function botPayload(text) {
  return { type: MESSAGE_TYPE.BOT, payload: { text } };
}

module.exports = { errorPayload, botPayload };
