module.exports = {
  nowMs: () => Date.now(),
  hash: (s) => require('crypto').createHash('sha1').update(s).digest('hex')
};
