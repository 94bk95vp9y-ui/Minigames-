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
import pool from './pool/rules.js';
import golf from './golf/rules.js';
import tanks from './tanks/rules.js';
import chess from './chess/rules.js';
import hunt from './hunt/rules.js';
import reversi from './reversi/rules.js';
import bomb from './bomb/rules.js';
import cups from './cups/rules.js';
import darts from './darts/rules.js';
import checkers from './checkers/rules.js';
import mill from './mill/rules.js';
import mancala from './mancala/rules.js';
import hangman from './hangman/rules.js';
import emoji from './emoji/rules.js';

export const GAMES = { connect, know, reaction, draw, ships, memory, word, boxes, dice, cards, quiz, slf, pool, golf, tanks, chess, hunt, reversi, bomb, cups, darts, checkers, mill, mancala, hangman, emoji };
