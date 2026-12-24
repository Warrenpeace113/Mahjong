const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['card.js', 'engine.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
const src2 = process.env.EASY ? src.replace(/easy: \{[^}]*\}/, 'easy: ' + process.env.EASY) : src;
const m = { exports: {} }; vm.runInThisContext('(function(module){' + src2 + '\n})')(m); module.exports = m.exports;
