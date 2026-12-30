// Regeln aller Spiele. Ein neues Spiel hier und in index.js eintragen.
import connect from './connect/rules.js';
import know from './know/rules.js';
import reaction from './reaction/rules.js';
import draw from './draw/rules.js';
import ships from './ships/rules.js';
import memory from './memory/rules.js';
import word from './word/rules.js';
import boxes from './boxes/rules.js';
import dice from './dice/rules.js';
import cards from './cards/rules.js';
import quiz from './quiz/rules.js';
import slf from './slf/rules.js';

export const GAMES = { connect, know, reaction, draw, ships, memory, word, boxes, dice, cards, quiz, slf };
