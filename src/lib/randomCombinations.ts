const RARE_DIGRAMS = [
  'qx', 'jz', 'vq', 'zx', 'xj', 'kq', 'vb', 'fw', 'zp', 'mq',
  'bx', 'gw', 'kv', 'pz', 'yj', 'cf', 'dg', 'hm', 'ln', 'rw',
];

const SYMBOL_COMBOS = [
  '=>', '===', '!==', '&&', '||', '?.', '??', '<=', '>=', '!=',
  '[]', '{}', '()', '<>', '::', '->', '~/', '^$', '@#', '$$',
  '\\n', '\\t', '/*', '*/', '+=', '-=', '*=', '/=', '%=', '<<',
  '>>', '&=', '|=', '__', '--', ';;', '""', "''", '``', '::',
];

const NUMBER_SYMBOL_MIX = [
  '0x1F', '3.14', '99%', 'v2.4', 'p99', '#404', '$128', '8->9',
  'a[0]', 'm{k}', '(7*6)', '4+5=9', '1/2', '2^10', 'c_12', 'id:7',
];

const AWKWARD_WORDS = [
  'juxtapose', 'quixotic', 'zephyr', 'quartz', 'symlink', 'mutex',
  'async_fn', 'regex[]', 'kebab-case', 'CamelCase', 'SCREAM_SNAKE',
  'deserialize', 'cryptography', 'pneumatic', 'rhombus', 'glyphs',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generates a fresh multi-line drill of rare keyboard combinations.
 * @param lines Number of lines to generate (defaults to 6 for Free Practice).
 * @param tokensPerLine Number of tokens per line (defaults to 8).
 */
export function generateRandomCombinations(
  lines: number = 6,
  tokensPerLine: number = 8
): string {
  const output: string[] = [];

  for (let l = 0; l < lines; l++) {
    const tokens: string[] = [];
    for (let t = 0; t < tokensPerLine; t++) {
      const roll = Math.random();
      if (roll < 0.25) {
        const d = pickRandom(RARE_DIGRAMS);
        tokens.push(Math.random() < 0.4 ? d.toUpperCase() : `${d}${pickRandom(RARE_DIGRAMS)}`);
      } else if (roll < 0.55) {
        tokens.push(pickRandom(SYMBOL_COMBOS));
      } else if (roll < 0.8) {
        tokens.push(pickRandom(NUMBER_SYMBOL_MIX));
      } else {
        tokens.push(pickRandom(AWKWARD_WORDS));
      }
    }
    output.push(tokens.join(' '));
  }

  return output.join('\n');
}