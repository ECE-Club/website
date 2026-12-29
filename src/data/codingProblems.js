/*! @license
Coding problems adapted from Exercism's problem-specifications (https://github.com/exercism/problem-specifications).

The MIT License (MIT)

Copyright (c) 2014, 2019, 2021 Exercism

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// One a day, in this order, then from the top again. How to add one: docs/content.md
const codingProblems = [
  {
    // Ours, not from Exercism.
    title: 'Reading a Voltage',
    topic: 'Electronics',
    name: 'toMillivolts',
    params: [['reading', 'int']],
    returns: 'int',
    text: `A microcontroller measures voltage with a 10-bit converter. It gives 0 for 0 mV and 1023 for 3300 mV, and is a straight line in between.
Turn a reading into millivolts, rounded to the nearest whole number.
A loose wire can give nonsense: treat readings below 0 as 0, and readings above 1023 as 1023.`,
    tests: [
      { args: [1023], result: 3300 },
      { args: [512], result: 1652 },
      { args: [0], result: 0 },
      { args: [1], result: 3 },
      { args: [-5], result: 0 },
      { args: [4000], result: 3300 },
    ],
    hint: 'Bring the reading into range first, then ask what fraction of 1023 it is.',
    solutions: {
      python: `def toMillivolts(reading: int) -> int:
    safe = min(1023, max(0, reading))
    return round(safe / 1023 * 3300)`,
      cpp: `int toMillivolts(int reading) {
    int safe = min(1023, max(0, reading));
    return round(safe / 1023.0 * 3300);
}`,
      java: `static int toMillivolts(int reading) {
    int safe = Math.min(1023, Math.max(0, reading));
    return (int) Math.round(safe / 1023.0 * 3300);
}`,
      javascript: `function toMillivolts(reading) {
  const safe = Math.min(1023, Math.max(0, reading));
  return Math.round(safe / 1023 * 3300);
}`,
    },
  },
  {
    title: 'Pangram',
    topic: 'Text',
    name: 'isPangram',
    params: [['sentence', 'string']],
    returns: 'bool',
    text: `A pangram is a sentence that uses every letter of the English alphabet at least once.
Capitals do not matter, and neither does anything that is not a letter. Return true or false.`,
    tests: [
      { args: ['the quick brown fox jumps over the lazy dog'], result: true },
      { args: ['five boxing wizards jump quickly at it'], result: false },
      { args: [''], result: false },
      { args: ['the 1 quick brown fox jumps over the 2 lazy dogs'], result: true },
      { args: ['7h3 qu1ck brown fox jumps ov3r 7h3 lazy dog'], result: false },
      { args: ['abcdefghijklm ABCDEFGHIJKLM'], result: false },
    ],
    hint: 'Loop over the 26 letters of the alphabet instead of over the sentence.',
    solutions: {
      python: `def isPangram(sentence: str) -> bool:
    text = sentence.lower()
    return all(letter in text for letter in "abcdefghijklmnopqrstuvwxyz")`,
      cpp: `bool isPangram(string sentence) {
    set<char> seen;
    for (char character : sentence) {
        if (isalpha(character)) seen.insert(tolower(character));
    }
    return seen.size() == 26;
}`,
      java: `static boolean isPangram(String sentence) {
    String text = sentence.toLowerCase();
    for (char letter = 'a'; letter <= 'z'; letter++) {
        if (text.indexOf(letter) < 0) return false;
    }
    return true;
}`,
      javascript: `function isPangram(sentence) {
  const text = sentence.toLowerCase();
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    if (!text.includes(letter)) return false;
  }
  return true;
}`,
    },
  },
  {
    title: 'Run-Length Encoding',
    topic: 'Codes',
    name: 'compress',
    params: [['text', 'string']],
    returns: 'string',
    text: `Run-length encoding is a simple way to compress data. Replace each run of the same character with its length and the character.
A character that appears only once in a row gets no number, so "AABCCC" becomes "2AB3C".`,
    tests: [
      { args: ['AABBBCCCC'], result: '2A3B4C' },
      { args: ['XYZ'], result: 'XYZ' },
      { args: [''], result: '' },
      { args: ['WWWWWWWWWWWWBWWWWWWWWWWWWBBBWWWWWWWWWWWWWWWWWWWWWWWWB'], result: '12WB12W3B24WB' },
      { args: ['  hsqq qww  '], result: '2 hs2q q2w2 ' },
      { args: ['aabbbcccc'], result: '2a3b4c' },
    ],
    hint: 'Count while the next character is the same, and write the run down when it is not.',
    solutions: {
      python: `def compress(text: str) -> str:
    result = ""
    count = 1
    for i in range(len(text)):
        if i + 1 < len(text) and text[i] == text[i + 1]:
            count += 1
        else:
            result += (str(count) if count > 1 else "") + text[i]
            count = 1
    return result`,
      cpp: `string compress(string text) {
    string result;
    int count = 1;
    for (size_t i = 0; i < text.size(); i++) {
        if (i + 1 < text.size() && text[i] == text[i + 1]) {
            count++;
        } else {
            if (count > 1) result += to_string(count);
            result += text[i];
            count = 1;
        }
    }
    return result;
}`,
      java: `static String compress(String text) {
    String result = "";
    int count = 1;
    for (int i = 0; i < text.length(); i++) {
        if (i + 1 < text.length() && text.charAt(i) == text.charAt(i + 1)) {
            count++;
        } else {
            if (count > 1) result += count;
            result += text.charAt(i);
            count = 1;
        }
    }
    return result;
}`,
      javascript: `function compress(text) {
  let result = '';
  let count = 1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === text[i + 1]) {
      count++;
    } else {
      result += (count > 1 ? count : '') + text[i];
      count = 1;
    }
  }
  return result;
}`,
    },
  },
  {
    title: 'Sum of Multiples',
    topic: 'Numbers',
    name: 'sumOfMultiples',
    params: [['factors', 'int[]'], ['limit', 'int']],
    returns: 'int',
    text: `Add up every positive whole number below the limit that is a multiple of at least one of the factors. Count each number only once.
With factors 3 and 5 and limit 20, those are 3, 5, 6, 9, 10, 12, 15 and 18, so the answer is 78.`,
    tests: [
      { args: [[3, 5], 10], result: 23 },
      { args: [[3], 7], result: 9 },
      { args: [[3, 5], 1], result: 0 },
      { args: [[3, 5], 1000], result: 233168 },
      { args: [[4, 6], 15], result: 30 },
      { args: [[1], 100], result: 4950 },
      { args: [[], 10000], result: 0 },
    ],
    hint: 'Loop over the numbers, not over the multiples, and nothing gets counted twice.',
    solutions: {
      python: `def sumOfMultiples(factors: list[int], limit: int) -> int:
    return sum(n for n in range(1, limit) if any(n % factor == 0 for factor in factors))`,
      cpp: `int sumOfMultiples(vector<int> factors, int limit) {
    int sum = 0;
    for (int n = 1; n < limit; n++) {
        for (int factor : factors) {
            if (n % factor == 0) {
                sum += n;
                break;
            }
        }
    }
    return sum;
}`,
      java: `static int sumOfMultiples(int[] factors, int limit) {
    int sum = 0;
    for (int n = 1; n < limit; n++) {
        for (int factor : factors) {
            if (n % factor == 0) {
                sum += n;
                break;
            }
        }
    }
    return sum;
}`,
      javascript: `function sumOfMultiples(factors, limit) {
  let sum = 0;
  for (let n = 1; n < limit; n++) {
    if (factors.some((factor) => n % factor === 0)) sum += n;
  }
  return sum;
}`,
    },
  },
  {
    title: 'Variable Length Quantity',
    topic: 'Bits',
    name: 'encode',
    params: [['number', 'int']],
    returns: 'int[]',
    text: `MIDI files save space by writing a number in as few bytes as they can, with 7 bits of it in each byte.
Split the number into groups of 7 bits, with the largest part first. Add 128 to every byte except the last, to show that more follow.
Return the list of bytes. For example, 128 is 1 and 0 in groups of 7 bits, so it becomes 129, 0.`,
    tests: [
      { args: [127], result: [127] },
      { args: [128], result: [129, 0] },
      { args: [0], result: [0] },
      { args: [173], result: [129, 45] },
      { args: [8192], result: [192, 0] },
      { args: [16384], result: [129, 128, 0] },
      { args: [2097151], result: [255, 255, 127] },
    ],
    hint: 'Take the last 7 bits off with % 128, then keep dividing by 128 and putting new bytes in front.',
    solutions: {
      python: `def encode(number: int) -> list[int]:
    result = [number % 128]
    number //= 128
    while number > 0:
        result.insert(0, number % 128 + 128)
        number //= 128
    return result`,
      cpp: `vector<int> encode(int number) {
    vector<int> result = {number % 128};
    number /= 128;
    while (number > 0) {
        result.insert(result.begin(), number % 128 + 128);
        number /= 128;
    }
    return result;
}`,
      java: `static int[] encode(int number) {
    LinkedList<Integer> bytes = new LinkedList<>();
    bytes.addFirst(number % 128);
    number /= 128;
    while (number > 0) {
        bytes.addFirst(number % 128 + 128);
        number /= 128;
    }
    return bytes.stream().mapToInt(i -> i).toArray();
}`,
      javascript: `function encode(number) {
  const bytes = [number % 128];
  number = Math.floor(number / 128);
  while (number > 0) {
    bytes.unshift(number % 128 + 128);
    number = Math.floor(number / 128);
  }
  return bytes;
}`,
    },
  },
  {
    title: 'Resistor Colour',
    topic: 'Electronics',
    name: 'colourCode',
    params: [['colour', 'string']],
    returns: 'int',
    text: `Resistors use coloured bands to show numbers. The colours, from 0 to 9, are:
black, brown, red, orange, yellow, green, blue, violet, grey, white.
Return the number for a colour.`,
    tests: [
      { args: ['black'], result: 0 },
      { args: ['orange'], result: 3 },
      { args: ['white'], result: 9 },
      { args: ['blue'], result: 6 },
    ],
    hint: 'If the colours are in an array in the right order, where in the array is each one?',
    solutions: {
      python: `def colourCode(colour: str) -> int:
    colours = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"]
    return colours.index(colour)`,
      cpp: `int colourCode(string colour) {
    vector<string> colours = {"black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"};
    for (int i = 0; i < 10; i++) {
        if (colours[i] == colour) return i;
    }
    return -1;
}`,
      java: `static int colourCode(String colour) {
    List<String> colours = List.of("black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white");
    return colours.indexOf(colour);
}`,
      javascript: `function colourCode(colour) {
  const colours = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  return colours.indexOf(colour);
}`,
    },
  },
  {
    title: 'Leap Year',
    topic: 'Numbers',
    name: 'isLeap',
    params: [['year', 'int']],
    returns: 'bool',
    text: `A year is a leap year if it can be divided by 4. The exception is years that can be divided by 100, which are only leap years if they can also be divided by 400.
So 1900 was not a leap year, but 2000 was. Return true or false.`,
    tests: [
      { args: [1996], result: true },
      { args: [1900], result: false },
      { args: [2000], result: true },
      { args: [2015], result: false },
      { args: [1970], result: false },
      { args: [2100], result: false },
      { args: [2400], result: true },
    ],
    hint: 'Check the rarest rule first: 400, then 100, then 4.',
    solutions: {
      python: `def isLeap(year: int) -> bool:
    return (year % 4 == 0 and year % 100 != 0) or year % 400 == 0`,
      cpp: `bool isLeap(int year) {
    return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
}`,
      java: `static boolean isLeap(int year) {
    return (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
}`,
      javascript: `function isLeap(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}`,
    },
  },
  {
    title: 'Rotational Cipher',
    topic: 'Codes',
    name: 'rotateText',
    params: [['text', 'string'], ['key', 'int']],
    returns: 'string',
    text: `Move every letter forward in the alphabet by the key, going back to a after z. With key 2, "xyz" becomes "zab".
Capitals stay capitals, and everything that is not a letter stays as it is. The key is from 0 to 26.`,
    tests: [
      { args: ['OMG', 5], result: 'TRL' },
      { args: ['n', 13], result: 'a' },
      { args: ['a', 0], result: 'a' },
      { args: ['a', 26], result: 'a' },
      { args: ['O M G', 5], result: 'T R L' },
      { args: ['Testing 1 2 3 testing', 4], result: 'Xiwxmrk 1 2 3 xiwxmrk' },
      { args: ["Let's eat, Grandma!", 21], result: "Gzo'n zvo, Bmviyhv!" },
    ],
    hint: 'Find each letter in a string of the alphabet, add the key, and use % 26 to wrap around.',
    solutions: {
      python: `def rotateText(text: str, key: int) -> str:
    small = "abcdefghijklmnopqrstuvwxyz"
    result = ""
    for character in text:
        if character in small:
            result += small[(small.index(character) + key) % 26]
        elif character.lower() in small:
            result += small[(small.index(character.lower()) + key) % 26].upper()
        else:
            result += character
    return result`,
      cpp: `string rotateText(string text, int key) {
    for (char& character : text) {
        if (isalpha(character)) {
            char start = isupper(character) ? 'A' : 'a';
            character = start + (character - start + key) % 26;
        }
    }
    return text;
}`,
      java: `static String rotateText(String text, int key) {
    String result = "";
    for (char character : text.toCharArray()) {
        if (Character.isLetter(character)) {
            char start = Character.isUpperCase(character) ? 'A' : 'a';
            character = (char) (start + (character - start + key) % 26);
        }
        result += character;
    }
    return result;
}`,
      javascript: `function rotateText(text, key) {
  const small = 'abcdefghijklmnopqrstuvwxyz';
  const capital = small.toUpperCase();
  let result = '';
  for (const character of text) {
    const alphabet = small.includes(character) ? small : capital;
    const place = alphabet.indexOf(character);
    result += place < 0 ? character : alphabet[(place + key) % 26];
  }
  return result;
}`,
    },
  },
  {
    title: 'Acronym',
    topic: 'Text',
    name: 'acronym',
    params: [['phrase', 'string']],
    returns: 'string',
    text: `Shorten a phrase to the first letter of each word, in capitals. "Portable Network Graphics" becomes "PNG".
Spaces and hyphens separate words, and there can be several in a row. Ignore all other punctuation.`,
    tests: [
      { args: ['Portable Network Graphics'], result: 'PNG' },
      { args: ['Complementary metal-oxide semiconductor'], result: 'CMOS' },
      { args: ['Ruby on Rails'], result: 'ROR' },
      { args: ['First In, First Out'], result: 'FIFO' },
      { args: ['Light-Emitting Diode'], result: 'LED' },
      { args: ['Something - I made up from thin air'], result: 'SIMUFTA' },
    ],
    hint: 'A letter counts if it is the very first character, or if the one before it is a space or a hyphen.',
    solutions: {
      python: `def acronym(phrase: str) -> str:
    words = phrase.replace("-", " ").split()
    return "".join(word[0].upper() for word in words)`,
      cpp: `string acronym(string phrase) {
    string result;
    char previous = ' ';
    for (char character : phrase) {
        if (isalpha(character) && (previous == ' ' || previous == '-')) {
            result += toupper(character);
        }
        previous = character;
    }
    return result;
}`,
      java: `static String acronym(String phrase) {
    String result = "";
    for (String word : phrase.replace("-", " ").split(" ")) {
        if (!word.isEmpty()) result += word.substring(0, 1).toUpperCase();
    }
    return result;
}`,
      javascript: `function acronym(phrase) {
  const words = phrase.replaceAll('-', ' ').split(' ');
  return words.map((word) => word.charAt(0).toUpperCase()).join('');
}`,
    },
  },
  {
    title: 'Armstrong Numbers',
    topic: 'Numbers',
    name: 'isArmstrong',
    params: [['number', 'int']],
    returns: 'bool',
    text: `An Armstrong number equals the sum of its own digits, each raised to the power of how many digits there are.
153 is one, because it has 3 digits and 1 + 125 + 27 = 153. 154 is not.
Return true or false.`,
    tests: [
      { args: [153], result: true },
      { args: [100], result: false },
      { args: [0], result: true },
      { args: [5], result: true },
      { args: [10], result: false },
      { args: [9474], result: true },
      { args: [9475], result: false },
    ],
    hint: 'Take the digits off one at a time with % 10, but count them first, because the count is the power.',
    solutions: {
      python: `def isArmstrong(number: int) -> bool:
    digits = str(number)
    return sum(int(digit) ** len(digits) for digit in digits) == number`,
      cpp: `bool isArmstrong(int number) {
    string digits = to_string(number);
    int sum = 0;
    for (char digit : digits) {
        int power = 1;
        for (size_t i = 0; i < digits.size(); i++) power *= digit - '0';
        sum += power;
    }
    return sum == number;
}`,
      java: `static boolean isArmstrong(int number) {
    String digits = String.valueOf(number);
    int sum = 0;
    for (char digit : digits.toCharArray()) {
        sum += (int) Math.pow(digit - '0', digits.length());
    }
    return sum == number;
}`,
      javascript: `function isArmstrong(number) {
  const digits = String(number);
  let sum = 0;
  for (const digit of digits) {
    sum += Number(digit) ** digits.length;
  }
  return sum === number;
}`,
    },
  },
  {
    title: 'Protein Translation',
    topic: 'Codes',
    name: 'proteins',
    params: [['rna', 'string']],
    returns: 'string[]',
    text: `Cells read RNA three letters at a time. In this problem, each group of three stands for one of these:
AUG is Methionine.
UUU and UUC are Phenylalanine.
UUA and UUG are Leucine.
UGG is Tryptophan.
UAA, UAG and UGA mean stop: ignore them and everything after them.
Return the list of names. No other groups appear.`,
    tests: [
      { args: ['AUGUUUUGG'], result: ['Methionine', 'Phenylalanine', 'Tryptophan'] },
      { args: ['UAGUGG'], result: [] },
      { args: [''], result: [] },
      { args: ['UUUUUU'], result: ['Phenylalanine', 'Phenylalanine'] },
      { args: ['UUAUUG'], result: ['Leucine', 'Leucine'] },
      { args: ['UGGUAG'], result: ['Tryptophan'] },
      { args: ['AUGUUUUAA'], result: ['Methionine', 'Phenylalanine'] },
    ],
    hint: 'Go through the string in steps of 3, and leave the loop at the first group that means stop.',
    solutions: {
      python: `def proteins(rna: str) -> list[str]:
    names = {
        "AUG": "Methionine",
        "UUU": "Phenylalanine",
        "UUC": "Phenylalanine",
        "UUA": "Leucine",
        "UUG": "Leucine",
        "UGG": "Tryptophan",
    }
    result = []
    for i in range(0, len(rna), 3):
        group = rna[i:i + 3]
        if group not in names:
            break
        result.append(names[group])
    return result`,
      cpp: `vector<string> proteins(string rna) {
    map<string, string> names = {
        {"AUG", "Methionine"}, {"UUU", "Phenylalanine"}, {"UUC", "Phenylalanine"},
        {"UUA", "Leucine"}, {"UUG", "Leucine"}, {"UGG", "Tryptophan"},
    };
    vector<string> result;
    for (size_t i = 0; i < rna.size(); i += 3) {
        string group = rna.substr(i, 3);
        if (!names.count(group)) break;
        result.push_back(names[group]);
    }
    return result;
}`,
      java: `static String[] proteins(String rna) {
    Map<String, String> names = Map.of(
        "AUG", "Methionine", "UUU", "Phenylalanine", "UUC", "Phenylalanine",
        "UUA", "Leucine", "UUG", "Leucine", "UGG", "Tryptophan");
    List<String> result = new ArrayList<>();
    for (int i = 0; i < rna.length(); i += 3) {
        String name = names.get(rna.substring(i, i + 3));
        if (name == null) break;
        result.add(name);
    }
    return result.toArray(new String[0]);
}`,
      javascript: `function proteins(rna) {
  const names = {
    AUG: 'Methionine',
    UUU: 'Phenylalanine',
    UUC: 'Phenylalanine',
    UUA: 'Leucine',
    UUG: 'Leucine',
    UGG: 'Tryptophan',
  };
  const result = [];
  for (let i = 0; i < rna.length; i += 3) {
    const name = names[rna.slice(i, i + 3)];
    if (!name) break;
    result.push(name);
  }
  return result;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Rising Edges',
    topic: 'Electronics',
    name: 'risingEdges',
    params: [['samples', 'int[]']],
    returns: 'int',
    text: `A logic analyser records a signal as a list of 0s and 1s. A rising edge is a 0 followed directly by a 1.
Return how many rising edges there are. A signal that starts at 1 has no edge there.`,
    tests: [
      { args: [[0, 1, 1, 0, 1]], result: 2 },
      { args: [[1, 1, 0, 0]], result: 0 },
      { args: [[]], result: 0 },
      { args: [[1]], result: 0 },
      { args: [[0, 1, 0, 1, 0, 1]], result: 3 },
      { args: [[1, 0, 0, 0, 1]], result: 1 },
    ],
    hint: 'Compare each sample with the one just before it.',
    solutions: {
      python: `def risingEdges(samples: list[int]) -> int:
    edges = 0
    for i in range(1, len(samples)):
        if samples[i - 1] == 0 and samples[i] == 1:
            edges += 1
    return edges`,
      cpp: `int risingEdges(vector<int> samples) {
    int edges = 0;
    for (size_t i = 1; i < samples.size(); i++) {
        if (samples[i - 1] == 0 && samples[i] == 1) edges++;
    }
    return edges;
}`,
      java: `static int risingEdges(int[] samples) {
    int edges = 0;
    for (int i = 1; i < samples.length; i++) {
        if (samples[i - 1] == 0 && samples[i] == 1) edges++;
    }
    return edges;
}`,
      javascript: `function risingEdges(samples) {
  let edges = 0;
  for (let i = 1; i < samples.length; i++) {
    if (samples[i - 1] === 0 && samples[i] === 1) edges++;
  }
  return edges;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Signed Byte',
    topic: 'Bits',
    name: 'toSigned',
    params: [['value', 'int']],
    returns: 'int',
    text: `A temperature sensor sends one byte, from 0 to 255, that holds a signed number in two's complement.
Bytes from 0 to 127 mean exactly that. Bytes from 128 to 255 stand for -128 to -1, in that order.
Return the signed number.`,
    tests: [
      { args: [25], result: 25 },
      { args: [255], result: -1 },
      { args: [0], result: 0 },
      { args: [127], result: 127 },
      { args: [128], result: -128 },
      { args: [246], result: -10 },
    ],
    hint: 'How far apart are 255 and the -1 it stands for, and is it the same for 128 and -128?',
    solutions: {
      python: `def toSigned(value: int) -> int:
    return value - 256 if value > 127 else value`,
      cpp: `int toSigned(int value) {
    return value > 127 ? value - 256 : value;
}`,
      java: `static int toSigned(int value) {
    return value > 127 ? value - 256 : value;
}`,
      javascript: `function toSigned(value) {
  return value > 127 ? value - 256 : value;
}`,
    },
  },
  {
    title: 'DNA to RNA',
    topic: 'Codes',
    name: 'toRna',
    params: [['dna', 'string']],
    returns: 'string',
    text: `Turn a string of DNA letters into RNA by swapping each letter: G becomes C, C becomes G, T becomes A, and A becomes U.`,
    tests: [
      { args: ['ACGTGGTCTTAA'], result: 'UGCACCAGAAUU' },
      { args: ['C'], result: 'G' },
      { args: [''], result: '' },
      { args: ['G'], result: 'C' },
      { args: ['T'], result: 'A' },
      { args: ['A'], result: 'U' },
    ],
    hint: 'Go through the letters one at a time and add the new letter for each to a new string.',
    solutions: {
      python: `def toRna(dna: str) -> str:
    swaps = {"G": "C", "C": "G", "T": "A", "A": "U"}
    return "".join(swaps[letter] for letter in dna)`,
      cpp: `string toRna(string dna) {
    map<char, char> swaps = {{'G', 'C'}, {'C', 'G'}, {'T', 'A'}, {'A', 'U'}};
    string rna;
    for (char letter : dna) {
        rna += swaps[letter];
    }
    return rna;
}`,
      java: `static String toRna(String dna) {
    Map<Character, Character> swaps = Map.of('G', 'C', 'C', 'G', 'T', 'A', 'A', 'U');
    String rna = "";
    for (char letter : dna.toCharArray()) {
        rna += swaps.get(letter);
    }
    return rna;
}`,
      javascript: `function toRna(dna) {
  const swaps = { G: 'C', C: 'G', T: 'A', A: 'U' };
  let rna = '';
  for (const letter of dna) {
    rna += swaps[letter];
  }
  return rna;
}`,
    },
  },
  {
    title: 'Grains on a Chessboard',
    topic: 'Numbers',
    name: 'grains',
    params: [['square', 'int']],
    returns: 'int',
    text: `A chessboard has one grain of wheat on square 1, two on square 2, four on square 3, and so on, doubling each time.
Return how many grains are on the given square, from 1 to 31.`,
    tests: [
      { args: [1], result: 1 },
      { args: [4], result: 8 },
      { args: [2], result: 2 },
      { args: [3], result: 4 },
      { args: [16], result: 32768 },
      { args: [31], result: 1073741824 },
    ],
    hint: 'Write the first few squares as powers of two, and check the power for square 1.',
    solutions: {
      python: `def grains(square: int) -> int:
    return 2 ** (square - 1)`,
      cpp: `int grains(int square) {
    return 1 << (square - 1);
}`,
      java: `static int grains(int square) {
    return 1 << (square - 1);
}`,
      javascript: `function grains(square) {
  return 2 ** (square - 1);
}`,
    },
  },
  {
    title: 'Roman Numerals',
    topic: 'Text',
    name: 'toRoman',
    params: [['number', 'int']],
    returns: 'string',
    text: `Write a number from 1 to 3999 in Roman numerals. The letters are I (1), V (5), X (10), L (50), C (100), D (500) and M (1000).
They go from large to small, so 27 is XXVII. Instead of four of the same letter, a smaller one goes in front of a larger one:
IV (4), IX (9), XL (40), XC (90), CD (400) and CM (900).`,
    tests: [
      { args: [27], result: 'XXVII' },
      { args: [4], result: 'IV' },
      { args: [1], result: 'I' },
      { args: [9], result: 'IX' },
      { args: [48], result: 'XLVIII' },
      { args: [93], result: 'XCIII' },
      { args: [402], result: 'CDII' },
      { args: [1024], result: 'MXXIV' },
    ],
    hint: 'List all 13 values from 1000 down to 1, with 900 and 4 among them, and keep taking away the largest that fits.',
    solutions: {
      python: `def toRoman(number: int) -> str:
    values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1]
    letters = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"]
    result = ""
    for value, letter in zip(values, letters):
        while number >= value:
            result += letter
            number -= value
    return result`,
      cpp: `string toRoman(int number) {
    vector<int> values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
    vector<string> letters = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
    string result;
    for (size_t i = 0; i < values.size(); i++) {
        while (number >= values[i]) {
            result += letters[i];
            number -= values[i];
        }
    }
    return result;
}`,
      java: `static String toRoman(int number) {
    int[] values = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};
    String[] letters = {"M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"};
    String result = "";
    for (int i = 0; i < values.length; i++) {
        while (number >= values[i]) {
            result += letters[i];
            number -= values[i];
        }
    }
    return result;
}`,
      javascript: `function toRoman(number) {
  const values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const letters = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let result = '';
  for (let i = 0; i < values.length; i++) {
    while (number >= values[i]) {
      result += letters[i];
      number -= values[i];
    }
  }
  return result;
}`,
    },
  },
  {
    title: 'Binary to Decimal',
    topic: 'Bits',
    name: 'toDecimal',
    params: [['bits', 'string']],
    returns: 'int',
    text: `Turn a string of binary digits into the number it stands for.
Each digit is worth twice the one on its right, so "101" is 4 + 0 + 1 = 5. There may be extra zeros at the front.`,
    tests: [
      { args: ['11'], result: 3 },
      { args: ['11010'], result: 26 },
      { args: ['0'], result: 0 },
      { args: ['1001'], result: 9 },
      { args: ['10001101000'], result: 1128 },
      { args: ['000011111'], result: 31 },
    ],
    hint: 'Go from left to right: what happens to the value so far when one more digit is written after it?',
    solutions: {
      python: `def toDecimal(bits: str) -> int:
    value = 0
    for bit in bits:
        value = value * 2 + int(bit)
    return value`,
      cpp: `int toDecimal(string bits) {
    int value = 0;
    for (char bit : bits) {
        value = value * 2 + (bit - '0');
    }
    return value;
}`,
      java: `static int toDecimal(String bits) {
    int value = 0;
    for (char bit : bits.toCharArray()) {
        value = value * 2 + (bit - '0');
    }
    return value;
}`,
      javascript: `function toDecimal(bits) {
  let value = 0;
  for (const bit of bits) {
    value = value * 2 + Number(bit);
  }
  return value;
}`,
    },
  },
  {
    title: 'Raindrops',
    topic: 'Numbers',
    name: 'raindrops',
    params: [['number', 'int']],
    returns: 'string',
    text: `Turn a number into the sound of rain.
If it can be divided by 3, add "Pling".
If it can be divided by 5, add "Plang".
If it can be divided by 7, add "Plong".
Keep that order. If none of them fits, return the number itself as a string.`,
    tests: [
      { args: [15], result: 'PlingPlang' },
      { args: [8], result: '8' },
      { args: [3], result: 'Pling' },
      { args: [25], result: 'Plang' },
      { args: [14], result: 'Plong' },
      { args: [105], result: 'PlingPlangPlong' },
      { args: [52], result: '52' },
    ],
    hint: 'Start with an empty string, use three separate ifs, and see whether it is still empty at the end.',
    solutions: {
      python: `def raindrops(number: int) -> str:
    sound = ""
    if number % 3 == 0:
        sound += "Pling"
    if number % 5 == 0:
        sound += "Plang"
    if number % 7 == 0:
        sound += "Plong"
    return sound or str(number)`,
      cpp: `string raindrops(int number) {
    string sound;
    if (number % 3 == 0) sound += "Pling";
    if (number % 5 == 0) sound += "Plang";
    if (number % 7 == 0) sound += "Plong";
    return sound.empty() ? to_string(number) : sound;
}`,
      java: `static String raindrops(int number) {
    String sound = "";
    if (number % 3 == 0) sound += "Pling";
    if (number % 5 == 0) sound += "Plang";
    if (number % 7 == 0) sound += "Plong";
    return sound.isEmpty() ? String.valueOf(number) : sound;
}`,
      javascript: `function raindrops(number) {
  let sound = '';
  if (number % 3 === 0) sound += 'Pling';
  if (number % 5 === 0) sound += 'Plang';
  if (number % 7 === 0) sound += 'Plong';
  return sound || String(number);
}`,
    },
  },
  {
    title: 'Anagrams',
    topic: 'Text',
    name: 'findAnagrams',
    params: [['word', 'string'], ['candidates', 'string[]']],
    returns: 'string[]',
    text: `Two words are anagrams if they use exactly the same letters in a different order, such as "owns" and "snow".
Return the candidates that are anagrams of the word, in the same order and spelled the same way.
Capitals do not matter, and a word is never its own anagram.`,
    tests: [
      { args: ['solemn', ['lemons', 'cherry', 'melons']], result: ['lemons', 'melons'] },
      { args: ['good', ['dog', 'goody']], result: [] },
      { args: ['listen', ['enlists', 'google', 'inlets', 'banana']], result: ['inlets'] },
      { args: ['nose', ['Eons', 'ONES']], result: ['Eons', 'ONES'] },
      { args: ['tapper', ['patter']], result: [] },
      { args: ['BANANA', ['banana']], result: [] },
      { args: ['LISTEN', ['LISTEN', 'Silent']], result: ['Silent'] },
    ],
    hint: 'What do two anagrams have in common once you sort the letters of each?',
    solutions: {
      python: `def findAnagrams(word: str, candidates: list[str]) -> list[str]:
    target = word.lower()
    result = []
    for candidate in candidates:
        lower = candidate.lower()
        if lower != target and sorted(lower) == sorted(target):
            result.append(candidate)
    return result`,
      cpp: `string toLower(string text) {
    for (char& letter : text) letter = tolower(letter);
    return text;
}

string sortLetters(string text) {
    sort(text.begin(), text.end());
    return text;
}

vector<string> findAnagrams(string word, vector<string> candidates) {
    string target = toLower(word);
    vector<string> result;
    for (string candidate : candidates) {
        string lower = toLower(candidate);
        if (lower != target && sortLetters(lower) == sortLetters(target)) result.push_back(candidate);
    }
    return result;
}`,
      java: `static String sortLetters(String text) {
    char[] letters = text.toCharArray();
    Arrays.sort(letters);
    return new String(letters);
}

static String[] findAnagrams(String word, String[] candidates) {
    String target = word.toLowerCase();
    List<String> result = new ArrayList<>();
    for (String candidate : candidates) {
        String lower = candidate.toLowerCase();
        if (!lower.equals(target) && sortLetters(lower).equals(sortLetters(target))) result.add(candidate);
    }
    return result.toArray(new String[0]);
}`,
      javascript: `function findAnagrams(word, candidates) {
  const sorted = (text) => text.toLowerCase().split('').sort().join('');
  return candidates.filter((candidate) => (
    candidate.toLowerCase() !== word.toLowerCase() && sorted(candidate) === sorted(word)
  ));
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Backwards Byte',
    topic: 'Bits',
    name: 'reverseByte',
    params: [['value', 'int']],
    returns: 'int',
    text: `Two chips disagree about which bit to send first, so every byte arrives backwards.
Take a number from 0 to 255, reverse the order of its 8 bits, and return the new number.
For example, 6 is 00000110, which becomes 01100000, or 96.`,
    tests: [
      { args: [6], result: 96 },
      { args: [1], result: 128 },
      { args: [0], result: 0 },
      { args: [255], result: 255 },
      { args: [129], result: 129 },
      { args: [240], result: 15 },
      { args: [83], result: 202 },
    ],
    hint: 'Do this 8 times: take the last bit off the byte and add it to the end of the answer.',
    solutions: {
      python: `def reverseByte(value: int) -> int:
    result = 0
    for _ in range(8):
        result = result * 2 + (value & 1)
        value >>= 1
    return result`,
      cpp: `int reverseByte(int value) {
    int result = 0;
    for (int i = 0; i < 8; i++) {
        result = result * 2 + (value & 1);
        value >>= 1;
    }
    return result;
}`,
      java: `static int reverseByte(int value) {
    int result = 0;
    for (int i = 0; i < 8; i++) {
        result = result * 2 + (value & 1);
        value >>= 1;
    }
    return result;
}`,
      javascript: `function reverseByte(value) {
  let result = 0;
  for (let i = 0; i < 8; i++) {
    result = result * 2 + (value & 1);
    value = value >> 1;
  }
  return result;
}`,
    },
  },
  {
    title: 'Resistor Colour Trio',
    topic: 'Electronics',
    name: 'resistorLabel',
    params: [['colours', 'string[]']],
    returns: 'string',
    text: `The first two bands of a resistor give a two-digit number, and the third says how many zeros to add. The colours, from 0 to 9, are:
black, brown, red, orange, yellow, green, blue, violet, grey, white.
Return a label with the largest unit that fits: "ohms", "kiloohms" (1,000 ohms) or "megaohms" (1,000,000 ohms).
Red, black, red is 20 with two zeros, so 2000 ohms, or "2 kiloohms".`,
    tests: [
      { args: [['orange', 'orange', 'black']], result: '33 ohms' },
      { args: [['red', 'black', 'red']], result: '2 kiloohms' },
      { args: [['blue', 'grey', 'brown']], result: '680 ohms' },
      { args: [['yellow', 'violet', 'yellow']], result: '470 kiloohms' },
      { args: [['blue', 'violet', 'blue']], result: '67 megaohms' },
      { args: [['black', 'black', 'black']], result: '0 ohms' },
      { args: [['green', 'brown', 'orange']], result: '51 kiloohms' },
    ],
    hint: 'Work out the value in ohms first, then divide by 1000 and move up one unit for as long as it is at least 1000.',
    solutions: {
      python: `def resistorLabel(colours: list[str]) -> str:
    order = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"]
    units = ["ohms", "kiloohms", "megaohms"]
    first, second, zeros = [order.index(colour) for colour in colours]
    value = (first * 10 + second) * 10 ** zeros
    unit = 0
    while value >= 1000 and unit < 2:
        value //= 1000
        unit += 1
    return str(value) + " " + units[unit]`,
      cpp: `string resistorLabel(vector<string> colours) {
    vector<string> order = {"black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"};
    vector<string> units = {"ohms", "kiloohms", "megaohms"};
    vector<int> bands;
    for (string colour : colours) {
        bands.push_back(find(order.begin(), order.end(), colour) - order.begin());
    }
    int value = bands[0] * 10 + bands[1];
    for (int i = 0; i < bands[2]; i++) value *= 10;
    int unit = 0;
    while (value >= 1000 && unit < 2) {
        value /= 1000;
        unit++;
    }
    return to_string(value) + " " + units[unit];
}`,
      java: `static String resistorLabel(String[] colours) {
    List<String> order = List.of("black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white");
    String[] units = {"ohms", "kiloohms", "megaohms"};
    int value = order.indexOf(colours[0]) * 10 + order.indexOf(colours[1]);
    for (int i = 0; i < order.indexOf(colours[2]); i++) value *= 10;
    int unit = 0;
    while (value >= 1000 && unit < 2) {
        value /= 1000;
        unit++;
    }
    return value + " " + units[unit];
}`,
      javascript: `function resistorLabel(colours) {
  const order = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  const units = ['ohms', 'kiloohms', 'megaohms'];
  const [first, second, zeros] = colours.map((colour) => order.indexOf(colour));
  let value = (first * 10 + second) * 10 ** zeros;
  let unit = 0;
  while (value >= 1000 && unit < 2) {
    value /= 1000;
    unit++;
  }
  return value + ' ' + units[unit];
}`,
    },
  },
  {
    title: 'Difference of Squares',
    topic: 'Numbers',
    name: 'difference',
    params: [['n', 'int']],
    returns: 'int',
    text: `Take the whole numbers from 1 to n. Work out the square of their sum, and the sum of their squares.
Return the first minus the second. For n = 3, that is (1 + 2 + 3) squared, minus 1 + 4 + 9, so 36 - 14 = 22.`,
    tests: [
      { args: [5], result: 170 },
      { args: [1], result: 0 },
      { args: [3], result: 22 },
      { args: [100], result: 25164150 },
    ],
    hint: 'One loop can keep both totals going, and the squaring of the sum waits until the end.',
    solutions: {
      python: `def difference(n: int) -> int:
    numbers = range(1, n + 1)
    return sum(numbers) ** 2 - sum(i * i for i in numbers)`,
      cpp: `int difference(int n) {
    int sum = 0;
    int squares = 0;
    for (int i = 1; i <= n; i++) {
        sum += i;
        squares += i * i;
    }
    return sum * sum - squares;
}`,
      java: `static int difference(int n) {
    int sum = 0;
    int squares = 0;
    for (int i = 1; i <= n; i++) {
        sum += i;
        squares += i * i;
    }
    return sum * sum - squares;
}`,
      javascript: `function difference(n) {
  let sum = 0;
  let squares = 0;
  for (let i = 1; i <= n; i++) {
    sum += i;
    squares += i * i;
  }
  return sum * sum - squares;
}`,
    },
  },
  {
    title: 'Transpose',
    topic: 'Lists',
    name: 'transpose',
    params: [['rows', 'string[]']],
    returns: 'string[]',
    text: `Turn rows into columns. The first characters of all the rows make up the first new row, the second characters make up the second, and so on.
Each row is a string, and all rows have the same length.`,
    tests: [
      { args: [['ABC', '123']], result: ['A1', 'B2', 'C3'] },
      { args: [['A1']], result: ['A', '1'] },
      { args: [[]], result: [] },
      { args: [['A', '1']], result: ['A1'] },
      { args: [['ROBOT', 'LASER', 'DIODE']], result: ['RLD', 'OAI', 'BSO', 'OED', 'TRE'] },
      { args: [['FRACTURE', 'OUTLINED', 'BLOOMING', 'SEPTETTE']], result: ['FOBS', 'RULE', 'ATOP', 'CLOT', 'TIME', 'UNIT', 'RENT', 'EDGE'] },
    ],
    hint: 'Loop over the columns on the outside and over the rows on the inside.',
    solutions: {
      python: `def transpose(rows: list[str]) -> list[str]:
    return ["".join(column) for column in zip(*rows)]`,
      cpp: `vector<string> transpose(vector<string> rows) {
    vector<string> result;
    if (rows.empty()) return result;
    for (size_t column = 0; column < rows[0].size(); column++) {
        string text;
        for (string row : rows) text += row[column];
        result.push_back(text);
    }
    return result;
}`,
      java: `static String[] transpose(String[] rows) {
    if (rows.length == 0) return rows;
    String[] result = new String[rows[0].length()];
    for (int column = 0; column < result.length; column++) {
        result[column] = "";
        for (String row : rows) result[column] += row.charAt(column);
    }
    return result;
}`,
      javascript: `function transpose(rows) {
  const result = [];
  const width = rows.length === 0 ? 0 : rows[0].length;
  for (let column = 0; column < width; column++) {
    result.push(rows.map((row) => row[column]).join(''));
  }
  return result;
}`,
    },
  },
  {
    title: 'Scrabble Score',
    topic: 'Text',
    name: 'scrabble',
    params: [['word', 'string']],
    returns: 'int',
    text: `Add up the Scrabble value of each letter in a word. Capitals do not matter.
A, E, I, O, U, L, N, R, S and T are worth 1.
D and G are worth 2.
B, C, M and P are worth 3.
F, H, V, W and Y are worth 4.
K is worth 5.
J and X are worth 8.
Q and Z are worth 10.`,
    tests: [
      { args: ['street'], result: 6 },
      { args: ['quirky'], result: 22 },
      { args: ['a'], result: 1 },
      { args: ['zoo'], result: 12 },
      { args: ['OxyphenButazone'], result: 41 },
      { args: [''], result: 0 },
      { args: ['abcdefghijklmnopqrstuvwxyz'], result: 87 },
    ],
    hint: 'Keep one string of letters for each value, and find the one that includes your letter.',
    solutions: {
      python: `def scrabble(word: str) -> int:
    groups = {1: "aeioulnrst", 2: "dg", 3: "bcmp", 4: "fhvwy", 5: "k", 8: "jx", 10: "qz"}
    score = 0
    for letter in word.lower():
        for value, letters in groups.items():
            if letter in letters:
                score += value
    return score`,
      cpp: `int scrabble(string word) {
    // The points for a, b, c and so on
    vector<int> points = {1, 3, 3, 2, 1, 4, 2, 4, 1, 8, 5, 1, 3, 1, 1, 3, 10, 1, 1, 1, 1, 4, 4, 8, 4, 10};
    int score = 0;
    for (char letter : word) {
        score += points[tolower(letter) - 'a'];
    }
    return score;
}`,
      java: `static int scrabble(String word) {
    // The points for a, b, c and so on
    int[] points = {1, 3, 3, 2, 1, 4, 2, 4, 1, 8, 5, 1, 3, 1, 1, 3, 10, 1, 1, 1, 1, 4, 4, 8, 4, 10};
    int score = 0;
    for (char letter : word.toLowerCase().toCharArray()) {
        score += points[letter - 'a'];
    }
    return score;
}`,
      javascript: `function scrabble(word) {
  const groups = { 1: 'aeioulnrst', 2: 'dg', 3: 'bcmp', 4: 'fhvwy', 5: 'k', 8: 'jx', 10: 'qz' };
  let score = 0;
  for (const letter of word.toLowerCase()) {
    for (const value in groups) {
      if (groups[value].includes(letter)) score += Number(value);
    }
  }
  return score;
}`,
    },
  },
  {
    title: 'Perfect Numbers',
    topic: 'Numbers',
    name: 'classify',
    params: [['number', 'int']],
    returns: 'string',
    text: `Add up all the divisors of a number, leaving out the number itself. For 6 that is 1 + 2 + 3 = 6.
Return "perfect" if the sum equals the number, "abundant" if it is larger and "deficient" if it is smaller.`,
    tests: [
      { args: [6], result: 'perfect' },
      { args: [12], result: 'abundant' },
      { args: [28], result: 'perfect' },
      { args: [30], result: 'abundant' },
      { args: [4], result: 'deficient' },
      { args: [32], result: 'deficient' },
      { args: [1], result: 'deficient' },
    ],
    hint: 'Try every number below the given one, and add it when the remainder is 0.',
    solutions: {
      python: `def classify(number: int) -> str:
    total = sum(i for i in range(1, number) if number % i == 0)
    if total == number:
        return "perfect"
    return "abundant" if total > number else "deficient"`,
      cpp: `string classify(int number) {
    int sum = 0;
    for (int i = 1; i < number; i++) {
        if (number % i == 0) sum += i;
    }
    if (sum == number) return "perfect";
    return sum > number ? "abundant" : "deficient";
}`,
      java: `static String classify(int number) {
    int sum = 0;
    for (int i = 1; i < number; i++) {
        if (number % i == 0) sum += i;
    }
    if (sum == number) return "perfect";
    return sum > number ? "abundant" : "deficient";
}`,
      javascript: `function classify(number) {
  let sum = 0;
  for (let i = 1; i < number; i++) {
    if (number % i === 0) sum += i;
  }
  if (sum === number) return 'perfect';
  return sum > number ? 'abundant' : 'deficient';
}`,
    },
  },
  {
    title: 'Run-Length Decoding',
    topic: 'Codes',
    name: 'expand',
    params: [['code', 'string']],
    returns: 'string',
    text: `Undo run-length encoding: a number says how many times to repeat the character after it. A character with no number appears once.
So "2AB3C" becomes "AABCCC". Numbers can have more than one digit.`,
    tests: [
      { args: ['2A3B4C'], result: 'AABBBCCCC' },
      { args: ['XYZ'], result: 'XYZ' },
      { args: [''], result: '' },
      { args: ['12WB12W3B24WB'], result: 'WWWWWWWWWWWWBWWWWWWWWWWWWBBBWWWWWWWWWWWWWWWWWWWWWWWWB' },
      { args: ['2 hs2q q2w2 '], result: '  hsqq qww  ' },
      { args: ['2a3b4c'], result: 'aabbbcccc' },
    ],
    hint: 'Collect digits until you meet something else, then repeat that character and start again.',
    solutions: {
      python: `def expand(code: str) -> str:
    result = ""
    digits = ""
    for character in code:
        if character.isdigit():
            digits += character
        else:
            result += character * int(digits or 1)
            digits = ""
    return result`,
      cpp: `string expand(string code) {
    string result;
    int count = 0;
    for (char character : code) {
        if (isdigit(character)) {
            count = count * 10 + (character - '0');
        } else {
            result += string(max(count, 1), character);
            count = 0;
        }
    }
    return result;
}`,
      java: `static String expand(String code) {
    String result = "";
    int count = 0;
    for (char character : code.toCharArray()) {
        if (Character.isDigit(character)) {
            count = count * 10 + (character - '0');
        } else {
            result += String.valueOf(character).repeat(Math.max(count, 1));
            count = 0;
        }
    }
    return result;
}`,
      javascript: `function expand(code) {
  let result = '';
  let digits = '';
  for (const character of code) {
    if (character >= '0' && character <= '9') {
      digits += character;
    } else {
      result += character.repeat(Number(digits || 1));
      digits = '';
    }
  }
  return result;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Gray Code',
    topic: 'Bits',
    name: 'toGray',
    params: [['number', 'int']],
    returns: 'int',
    text: `Rotary encoders use Gray code, where only one bit changes from each number to the next.
Each bit of the Gray code is the XOR of the same bit in the number and the bit on its left. The leftmost bit stays the same.
For example, 6 is 110 in binary, and its Gray code is 101, which is 5. Return the Gray code as a number.`,
    tests: [
      { args: [6], result: 5 },
      { args: [2], result: 3 },
      { args: [0], result: 0 },
      { args: [1], result: 1 },
      { args: [7], result: 4 },
      { args: [8], result: 12 },
      { args: [255], result: 128 },
    ],
    hint: 'Shifting the number right by one lines each bit up with the bit on its left, and ^ is XOR.',
    solutions: {
      python: `def toGray(number: int) -> int:
    return number ^ (number >> 1)`,
      cpp: `int toGray(int number) {
    return number ^ (number >> 1);
}`,
      java: `static int toGray(int number) {
    return number ^ (number >> 1);
}`,
      javascript: `function toGray(number) {
  return number ^ (number >> 1);
}`,
    },
  },
  {
    title: 'Isosceles Triangle',
    topic: 'Numbers',
    name: 'isIsosceles',
    params: [['sides', 'int[]']],
    returns: 'bool',
    text: `A triangle is isosceles if at least two of its sides have the same length.
Given a list of three lengths, return true if they make an isosceles triangle.
They only make a triangle at all if the two shorter sides together are longer than the longest side.`,
    tests: [
      { args: [[3, 4, 4]], result: true },
      { args: [[2, 3, 4]], result: false },
      { args: [[4, 3, 4]], result: true },
      { args: [[4, 4, 4]], result: true },
      { args: [[1, 1, 3]], result: false },
      { args: [[3, 1, 1]], result: false },
      { args: [[1, 3, 1]], result: false },
    ],
    hint: 'Sort the sides first, and both rules get shorter.',
    solutions: {
      python: `def isIsosceles(sides: list[int]) -> bool:
    a, b, c = sorted(sides)
    return a + b > c and (a == b or b == c)`,
      cpp: `bool isIsosceles(vector<int> sides) {
    sort(sides.begin(), sides.end());
    int a = sides[0], b = sides[1], c = sides[2];
    return a + b > c && (a == b || b == c);
}`,
      java: `static boolean isIsosceles(int[] sides) {
    Arrays.sort(sides);
    int a = sides[0], b = sides[1], c = sides[2];
    return a + b > c && (a == b || b == c);
}`,
      javascript: `function isIsosceles(sides) {
  const [a, b, c] = sides.sort((x, y) => x - y);
  return a + b > c && (a === b || b === c);
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Parallel Resistors',
    topic: 'Electronics',
    name: 'parallel',
    params: [['resistors', 'int[]']],
    returns: 'double',
    text: `Resistors in parallel combine like this: 1 / total = 1 / R1 + 1 / R2 + 1 / R3, and so on.
Given a list of resistor values in ohms, return the total, rounded to 2 decimals.
To round x to 2 decimals, multiply it by 100, round to a whole number, and divide by 100.`,
    tests: [
      { args: [[10, 10]], result: 5 },
      { args: [[100, 220]], result: 68.75 },
      { args: [[47]], result: 47 },
      { args: [[1000, 1]], result: 1 },
      { args: [[4, 4, 2]], result: 1 },
      { args: [[10, 20, 30]], result: 5.45 },
    ],
    hint: 'Add up the reciprocals in a loop, and take the reciprocal of the sum at the end.',
    solutions: {
      python: `def parallel(resistors: list[int]) -> float:
    total = 1 / sum(1 / resistor for resistor in resistors)
    return round(total, 2)`,
      cpp: `double parallel(vector<int> resistors) {
    double sum = 0;
    for (int resistor : resistors) {
        sum += 1.0 / resistor;
    }
    return round(100 / sum) / 100;
}`,
      java: `static double parallel(int[] resistors) {
    double sum = 0;
    for (int resistor : resistors) {
        sum += 1.0 / resistor;
    }
    return Math.round(100 / sum) / 100.0;
}`,
      javascript: `function parallel(resistors) {
  let sum = 0;
  for (const resistor of resistors) {
    sum += 1 / resistor;
  }
  return Math.round(100 / sum) / 100;
}`,
    },
  },
  {
    title: 'Allergies',
    topic: 'Bits',
    name: 'allergies',
    params: [['score', 'int']],
    returns: 'string[]',
    text: `An allergy test packs all its results into one score. Each item adds its own value:
eggs 1, peanuts 2, shellfish 4, strawberries 8, tomatoes 16, chocolate 32, pollen 64, cats 128.
Return the list of items the person is allergic to, in the order above. For example, 34 is peanuts and chocolate.
The score may also contain larger values, such as 256 or 512, for items that are not on the list. Ignore those.`,
    tests: [
      { args: [3], result: ['eggs', 'peanuts'] },
      { args: [248], result: ['strawberries', 'tomatoes', 'chocolate', 'pollen', 'cats'] },
      { args: [0], result: [] },
      { args: [8], result: ['strawberries'] },
      { args: [5], result: ['eggs', 'shellfish'] },
      { args: [257], result: ['eggs'] },
      { args: [509], result: ['eggs', 'shellfish', 'strawberries', 'tomatoes', 'chocolate', 'pollen', 'cats'] },
    ],
    hint: 'Each item has one bit of the score to itself, and & can test one bit at a time.',
    solutions: {
      python: `def allergies(score: int) -> list[str]:
    items = ["eggs", "peanuts", "shellfish", "strawberries", "tomatoes", "chocolate", "pollen", "cats"]
    return [item for i, item in enumerate(items) if score & (1 << i)]`,
      cpp: `vector<string> allergies(int score) {
    vector<string> items = {"eggs", "peanuts", "shellfish", "strawberries", "tomatoes", "chocolate", "pollen", "cats"};
    vector<string> result;
    for (int i = 0; i < 8; i++) {
        if (score & (1 << i)) result.push_back(items[i]);
    }
    return result;
}`,
      java: `static String[] allergies(int score) {
    String[] items = {"eggs", "peanuts", "shellfish", "strawberries", "tomatoes", "chocolate", "pollen", "cats"};
    List<String> result = new ArrayList<>();
    for (int i = 0; i < 8; i++) {
        if ((score & (1 << i)) != 0) result.add(items[i]);
    }
    return result.toArray(new String[0]);
}`,
      javascript: `function allergies(score) {
  const items = ['eggs', 'peanuts', 'shellfish', 'strawberries', 'tomatoes', 'chocolate', 'pollen', 'cats'];
  return items.filter((item, i) => score & (1 << i));
}`,
    },
  },
  {
    title: 'Isogram',
    topic: 'Text',
    name: 'isIsogram',
    params: [['phrase', 'string']],
    returns: 'bool',
    text: `An isogram is a word or phrase in which no letter appears twice, such as "background".
Capitals do not matter. Spaces and hyphens may appear as often as they like. Return true or false.`,
    tests: [
      { args: ['isogram'], result: true },
      { args: ['eleven'], result: false },
      { args: [''], result: true },
      { args: ['Alphabet'], result: false },
      { args: ['thumbscrew-japingly'], result: true },
      { args: ['six-year-old'], result: true },
      { args: ['blocky fudge wins'], result: true },
      { args: ['angola'], result: false },
    ],
    hint: 'Remember the letters you have already seen, and skip the characters that may repeat.',
    solutions: {
      python: `def isIsogram(phrase: str) -> bool:
    letters = [letter for letter in phrase.lower() if letter not in " -"]
    return len(letters) == len(set(letters))`,
      cpp: `bool isIsogram(string phrase) {
    set<char> seen;
    for (char character : phrase) {
        if (character == ' ' || character == '-') continue;
        char letter = tolower(character);
        if (seen.count(letter)) return false;
        seen.insert(letter);
    }
    return true;
}`,
      java: `static boolean isIsogram(String phrase) {
    Set<Character> seen = new HashSet<>();
    for (char letter : phrase.toLowerCase().toCharArray()) {
        if (letter == ' ' || letter == '-') continue;
        if (!seen.add(letter)) return false;
    }
    return true;
}`,
      javascript: `function isIsogram(phrase) {
  const seen = [];
  for (const letter of phrase.toLowerCase()) {
    if (letter === ' ' || letter === '-') continue;
    if (seen.includes(letter)) return false;
    seen.push(letter);
  }
  return true;
}`,
    },
  },
  {
    title: 'Square Root',
    topic: 'Numbers',
    name: 'squareRoot',
    params: [['number', 'int']],
    returns: 'int',
    text: `Return the square root of a whole number. The answer is always a whole number too.
Some small processors have no square root function, so try it without a built-in one.`,
    tests: [
      { args: [25], result: 5 },
      { args: [1], result: 1 },
      { args: [4], result: 2 },
      { args: [196], result: 14 },
      { args: [65025], result: 255 },
    ],
    hint: 'Count up until the number times itself is large enough, or halve the search range each time.',
    solutions: {
      python: `def squareRoot(number: int) -> int:
    root = 0
    while root * root < number:
        root += 1
    return root`,
      cpp: `int squareRoot(int number) {
    int root = 0;
    while (root * root < number) root++;
    return root;
}`,
      java: `static int squareRoot(int number) {
    int root = 0;
    while (root * root < number) root++;
    return root;
}`,
      javascript: `function squareRoot(number) {
  let root = 0;
  while (root * root < number) root++;
  return root;
}`,
    },
  },
  {
    title: "Pascal's Triangle",
    topic: 'Lists',
    name: 'pascalRow',
    params: [['row', 'int']],
    returns: 'int[]',
    text: `In Pascal's triangle, each row starts and ends with 1, and every other number is the sum of the two above it.
Row 1 is 1, row 2 is 1 1, row 3 is 1 2 1, and row 4 is 1 3 3 1. Return the numbers in the given row.`,
    tests: [
      { args: [4], result: [1, 3, 3, 1] },
      { args: [1], result: [1] },
      { args: [2], result: [1, 1] },
      { args: [3], result: [1, 2, 1] },
      { args: [5], result: [1, 4, 6, 4, 1] },
      { args: [10], result: [1, 9, 36, 84, 126, 126, 84, 36, 9, 1] },
    ],
    hint: 'Start with row 1 and build each row from the one before it, until you reach the row you need.',
    solutions: {
      python: `def pascalRow(row: int) -> list[int]:
    numbers = [1]
    for _ in range(row - 1):
        middle = [numbers[i - 1] + numbers[i] for i in range(1, len(numbers))]
        numbers = [1] + middle + [1]
    return numbers`,
      cpp: `vector<int> pascalRow(int row) {
    vector<int> numbers = {1};
    for (int r = 2; r <= row; r++) {
        vector<int> next(r, 1);
        for (int i = 1; i < r - 1; i++) {
            next[i] = numbers[i - 1] + numbers[i];
        }
        numbers = next;
    }
    return numbers;
}`,
      java: `static int[] pascalRow(int row) {
    int[] numbers = {1};
    for (int r = 2; r <= row; r++) {
        int[] next = new int[r];
        next[0] = 1;
        next[r - 1] = 1;
        for (int i = 1; i < r - 1; i++) {
            next[i] = numbers[i - 1] + numbers[i];
        }
        numbers = next;
    }
    return numbers;
}`,
      javascript: `function pascalRow(row) {
  let numbers = [1];
  for (let r = 2; r <= row; r++) {
    const next = [1];
    for (let i = 1; i < numbers.length; i++) {
      next.push(numbers[i - 1] + numbers[i]);
    }
    next.push(1);
    numbers = next;
  }
  return numbers;
}`,
    },
  },
  {
    title: 'Next in Line',
    topic: 'Text',
    name: 'ticket',
    params: [['number', 'int']],
    returns: 'string',
    text: `A shop prints each customer's place in line, such as "1st" or "12th". Return the number with its ending.
Numbers ending in 1, 2 and 3 get "st", "nd" and "rd". All others get "th", and so do numbers ending in 11, 12 and 13.`,
    tests: [
      { args: [1], result: '1st' },
      { args: [11], result: '11th' },
      { args: [2], result: '2nd' },
      { args: [3], result: '3rd' },
      { args: [4], result: '4th' },
      { args: [13], result: '13th' },
      { args: [22], result: '22nd' },
      { args: [112], result: '112th' },
    ],
    hint: 'Use % 100 to deal with 11, 12 and 13 first, then look at % 10.',
    solutions: {
      python: `def ticket(number: int) -> str:
    if 11 <= number % 100 <= 13:
        return str(number) + "th"
    endings = {1: "st", 2: "nd", 3: "rd"}
    return str(number) + endings.get(number % 10, "th")`,
      cpp: `string ticket(int number) {
    int lastTwo = number % 100;
    int last = number % 10;
    string ending = "th";
    if (lastTwo < 11 || lastTwo > 13) {
        if (last == 1) ending = "st";
        if (last == 2) ending = "nd";
        if (last == 3) ending = "rd";
    }
    return to_string(number) + ending;
}`,
      java: `static String ticket(int number) {
    int lastTwo = number % 100;
    int last = number % 10;
    String ending = "th";
    if (lastTwo < 11 || lastTwo > 13) {
        if (last == 1) ending = "st";
        if (last == 2) ending = "nd";
        if (last == 3) ending = "rd";
    }
    return number + ending;
}`,
      javascript: `function ticket(number) {
  const lastTwo = number % 100;
  const last = number % 10;
  if (lastTwo >= 11 && lastTwo <= 13) return number + 'th';
  if (last === 1) return number + 'st';
  if (last === 2) return number + 'nd';
  if (last === 3) return number + 'rd';
  return number + 'th';
}`,
    },
  },
  {
    title: 'Primes up to a Limit',
    topic: 'Numbers',
    name: 'primesUpTo',
    params: [['limit', 'int']],
    returns: 'int[]',
    text: `Return a list of all the primes from 2 up to and including the limit, smallest first.
A prime is a number above 1 that only 1 and itself divide evenly.`,
    tests: [
      { args: [10], result: [2, 3, 5, 7] },
      { args: [13], result: [2, 3, 5, 7, 11, 13] },
      { args: [1], result: [] },
      { args: [2], result: [2] },
    ],
    hint: 'A number is prime if none of the smaller primes you have already found divides it.',
    solutions: {
      python: `def primesUpTo(limit: int) -> list[int]:
    primes = []
    for n in range(2, limit + 1):
        if all(n % prime != 0 for prime in primes):
            primes.append(n)
    return primes`,
      cpp: `vector<int> primesUpTo(int limit) {
    vector<int> primes;
    for (int n = 2; n <= limit; n++) {
        bool isPrime = true;
        for (int prime : primes) {
            if (n % prime == 0) isPrime = false;
        }
        if (isPrime) primes.push_back(n);
    }
    return primes;
}`,
      java: `static int[] primesUpTo(int limit) {
    List<Integer> primes = new ArrayList<>();
    for (int n = 2; n <= limit; n++) {
        boolean isPrime = true;
        for (int prime : primes) {
            if (n % prime == 0) isPrime = false;
        }
        if (isPrime) primes.add(n);
    }
    return primes.stream().mapToInt(i -> i).toArray();
}`,
      javascript: `function primesUpTo(limit) {
  const primes = [];
  for (let n = 2; n <= limit; n++) {
    if (primes.every((prime) => n % prime !== 0)) primes.push(n);
  }
  return primes;
}`,
    },
  },
  {
    title: 'High Scores',
    topic: 'Lists',
    name: 'topThree',
    params: [['scores', 'int[]']],
    returns: 'int[]',
    text: `Return the three highest scores, highest first. The same score can appear more than once.
If there are fewer than three, return all of them.`,
    tests: [
      { args: [[10, 30, 90, 30, 100, 20, 10, 0, 30, 40, 40, 70, 70]], result: [100, 90, 70] },
      { args: [[30, 70]], result: [70, 30] },
      { args: [[20, 10, 30]], result: [30, 20, 10] },
      { args: [[40, 20, 40, 30]], result: [40, 40, 30] },
      { args: [[40]], result: [40] },
    ],
    hint: 'Sort from highest to lowest, then take three, or fewer if there are not enough.',
    solutions: {
      python: `def topThree(scores: list[int]) -> list[int]:
    return sorted(scores, reverse=True)[:3]`,
      cpp: `vector<int> topThree(vector<int> scores) {
    sort(scores.begin(), scores.end(), greater<int>());
    if (scores.size() > 3) scores.resize(3);
    return scores;
}`,
      java: `static int[] topThree(int[] scores) {
    Arrays.sort(scores);
    int[] top = new int[Math.min(3, scores.length)];
    for (int i = 0; i < top.length; i++) {
        top[i] = scores[scores.length - 1 - i];
    }
    return top;
}`,
      javascript: `function topThree(scores) {
  return scores.sort((a, b) => b - a).slice(0, 3);
}`,
    },
  },
  {
    title: 'Series',
    topic: 'Text',
    name: 'slices',
    params: [['digits', 'string'], ['size', 'int']],
    returns: 'string[]',
    text: `Return every run of neighbouring digits of the given size, in order.
For "49142" and 3, those are "491", "914" and "142". The size is never larger than the string.`,
    tests: [
      { args: ['9142', 2], result: ['91', '14', '42'] },
      { args: ['777777', 3], result: ['777', '777', '777', '777'] },
      { args: ['1', 1], result: ['1'] },
      { args: ['12', 1], result: ['1', '2'] },
      { args: ['35', 2], result: ['35'] },
      { args: ['918493904243', 5], result: ['91849', '18493', '84939', '49390', '93904', '39042', '90424', '04243'] },
    ],
    hint: 'Each piece starts one digit after the last one, so where is the last start that still fits?',
    solutions: {
      python: `def slices(digits: str, size: int) -> list[str]:
    return [digits[start:start + size] for start in range(len(digits) - size + 1)]`,
      cpp: `vector<string> slices(string digits, int size) {
    vector<string> result;
    for (int start = 0; start + size <= (int) digits.size(); start++) {
        result.push_back(digits.substr(start, size));
    }
    return result;
}`,
      java: `static String[] slices(String digits, int size) {
    String[] result = new String[digits.length() - size + 1];
    for (int start = 0; start < result.length; start++) {
        result[start] = digits.substring(start, start + size);
    }
    return result;
}`,
      javascript: `function slices(digits, size) {
  const result = [];
  for (let start = 0; start + size <= digits.length; start++) {
    result.push(digits.slice(start, start + size));
  }
  return result;
}`,
    },
  },
  {
    title: 'Atbash Cipher',
    topic: 'Codes',
    name: 'atbash',
    params: [['text', 'string']],
    returns: 'string',
    text: `This ancient cipher swaps the alphabet with its mirror image: a becomes z, b becomes y, c becomes x, and so on.
Write the result in small letters. Keep digits as they are, and leave out spaces and punctuation.
Then put a space after every 5 characters, but not at the end.`,
    tests: [
      { args: ['yes'], result: 'bvh' },
      { args: ['mindblowingly'], result: 'nrmwy oldrm tob' },
      { args: ['OMG'], result: 'lnt' },
      { args: ['O M G'], result: 'lnt' },
      { args: ['Testing,1 2 3, testing.'], result: 'gvhgr mt123 gvhgr mt' },
      { args: ['Truth is fiction.'], result: 'gifgs rhurx grlm' },
    ],
    hint: 'Find the letter in "abcdefghijklmnopqrstuvwxyz" and count the same distance from the other end.',
    solutions: {
      python: `def atbash(text: str) -> str:
    alphabet = "abcdefghijklmnopqrstuvwxyz"
    result = ""
    count = 0
    for character in text.lower():
        if character in alphabet:
            character = alphabet[25 - alphabet.index(character)]
        elif not character.isdigit():
            continue
        if count > 0 and count % 5 == 0:
            result += " "
        result += character
        count += 1
    return result`,
      cpp: `string atbash(string text) {
    string result;
    int count = 0;
    for (char character : text) {
        if (!isalnum(character)) continue;
        if (count > 0 && count % 5 == 0) result += ' ';
        result += isdigit(character) ? character : 'z' - (tolower(character) - 'a');
        count++;
    }
    return result;
}`,
      java: `static String atbash(String text) {
    String result = "";
    int count = 0;
    for (char character : text.toLowerCase().toCharArray()) {
        if (!Character.isLetterOrDigit(character)) continue;
        if (count > 0 && count % 5 == 0) result += " ";
        result += Character.isDigit(character) ? character : (char) ('z' - (character - 'a'));
        count++;
    }
    return result;
}`,
      javascript: `function atbash(text) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';
  let result = '';
  let count = 0;
  for (const character of text.toLowerCase()) {
    const place = alphabet.indexOf(character);
    const isDigit = character >= '0' && character <= '9';
    if (place < 0 && !isDigit) continue;
    if (count > 0 && count % 5 === 0) result += ' ';
    result += isDigit ? character : alphabet[25 - place];
    count++;
  }
  return result;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Hex to Bits',
    topic: 'Bits',
    name: 'hexToBits',
    params: [['hex', 'string']],
    returns: 'string',
    text: `Each hex digit stands for exactly 4 bits: 0 is 0000, 9 is 1001, A is 1010 and F is 1111.
Turn a string of hex digits into a string of bits. Letters may be capital or small.`,
    tests: [
      { args: ['A3'], result: '10100011' },
      { args: ['0'], result: '0000' },
      { args: ['F'], result: '1111' },
      { args: ['ff'], result: '11111111' },
      { args: ['1C'], result: '00011100' },
      { args: ['BEEF'], result: '1011111011101111' },
    ],
    hint: 'Work out the value of each digit first, then test it for 8, 4, 2 and 1 in turn.',
    solutions: {
      python: `def hexToBits(hex: str) -> str:
    bits = ""
    for digit in hex:
        bits += format(int(digit, 16), "04b")
    return bits`,
      cpp: `string hexToBits(string hex) {
    string bits;
    for (char digit : hex) {
        int value = isdigit(digit) ? digit - '0' : toupper(digit) - 'A' + 10;
        for (int bit = 8; bit > 0; bit /= 2) {
            bits += value & bit ? '1' : '0';
        }
    }
    return bits;
}`,
      java: `static String hexToBits(String hex) {
    String bits = "";
    for (char digit : hex.toCharArray()) {
        int value = Character.digit(digit, 16);
        for (int bit = 8; bit > 0; bit /= 2) {
            bits += (value & bit) != 0 ? "1" : "0";
        }
    }
    return bits;
}`,
      javascript: `function hexToBits(hex) {
  let bits = '';
  for (const digit of hex) {
    bits += parseInt(digit, 16).toString(2).padStart(4, '0');
  }
  return bits;
}`,
    },
  },
  {
    title: 'Prime Factors',
    topic: 'Numbers',
    name: 'primeFactors',
    params: [['number', 'int']],
    returns: 'int[]',
    text: `Return the primes that multiply together to give the number, smallest first. Repeat a prime as often as it is needed.
For example, 60 is 2 x 2 x 3 x 5. The number 1 has no prime factors.`,
    tests: [
      { args: [12], result: [2, 2, 3] },
      { args: [1], result: [] },
      { args: [2], result: [2] },
      { args: [9], result: [3, 3] },
      { args: [8], result: [2, 2, 2] },
      { args: [625], result: [5, 5, 5, 5] },
      { args: [901255], result: [5, 17, 23, 461] },
    ],
    hint: 'Divide by 2 for as long as you can, then try 3, and so on until only 1 is left.',
    solutions: {
      python: `def primeFactors(number: int) -> list[int]:
    factors = []
    divisor = 2
    while number > 1:
        while number % divisor == 0:
            factors.append(divisor)
            number //= divisor
        divisor += 1
    return factors`,
      cpp: `vector<int> primeFactors(int number) {
    vector<int> factors;
    for (int divisor = 2; number > 1; divisor++) {
        while (number % divisor == 0) {
            factors.push_back(divisor);
            number /= divisor;
        }
    }
    return factors;
}`,
      java: `static int[] primeFactors(int number) {
    List<Integer> factors = new ArrayList<>();
    for (int divisor = 2; number > 1; divisor++) {
        while (number % divisor == 0) {
            factors.add(divisor);
            number /= divisor;
        }
    }
    return factors.stream().mapToInt(i -> i).toArray();
}`,
      javascript: `function primeFactors(number) {
  const factors = [];
  for (let divisor = 2; number > 1; divisor++) {
    while (number % divisor === 0) {
      factors.push(divisor);
      number /= divisor;
    }
  }
  return factors;
}`,
    },
  },
  {
    title: 'Nucleotide Count',
    topic: 'Codes',
    name: 'countNucleotides',
    params: [['dna', 'string']],
    returns: 'int[]',
    text: `DNA is written with the letters A, C, G and T. Count how often each one appears.
Return a list of the four counts in that order: A, C, G, T.`,
    tests: [
      { args: ['G'], result: [0, 0, 1, 0] },
      { args: ['AGCTTTTCATTCTGACTGCAACGGGCAATATGTCTCTGTGTGGATTAAAAAAAGAGTGTCTGATAGCAGC'], result: [20, 12, 17, 21] },
      { args: [''], result: [0, 0, 0, 0] },
      { args: ['GGGGGGG'], result: [0, 0, 7, 0] },
    ],
    hint: 'The position of a letter in "ACGT" tells you which count to raise.',
    solutions: {
      python: `def countNucleotides(dna: str) -> list[int]:
    return [dna.count(letter) for letter in "ACGT"]`,
      cpp: `vector<int> countNucleotides(string dna) {
    string letters = "ACGT";
    vector<int> counts(4, 0);
    for (char letter : dna) {
        counts[letters.find(letter)]++;
    }
    return counts;
}`,
      java: `static int[] countNucleotides(String dna) {
    int[] counts = new int[4];
    for (char letter : dna.toCharArray()) {
        counts["ACGT".indexOf(letter)]++;
    }
    return counts;
}`,
      javascript: `function countNucleotides(dna) {
  const counts = [0, 0, 0, 0];
  for (const letter of dna) {
    counts['ACGT'.indexOf(letter)]++;
  }
  return counts;
}`,
    },
  },
  {
    title: 'Matching Brackets',
    topic: 'Text',
    name: 'isPaired',
    params: [['text', 'string']],
    returns: 'bool',
    text: `Check that every (, [ and { in the text is closed by the matching ), ] or }, and that the pairs are nested properly.
So "{[]}" is fine, but "{[}]" is not. Ignore all other characters. Return true or false.`,
    tests: [
      { args: ['([{}({}[])])'], result: true },
      { args: ['[({]})'], result: false },
      { args: [''], result: true },
      { args: ['[['], result: false },
      { args: ['}{'], result: false },
      { args: ['{}[]'], result: true },
      { args: ['[]]'], result: false },
      { args: ['(((185 + 223.85) * 15) - 543)/2'], result: true },
    ],
    hint: 'Keep a stack of the brackets still open, because the last one opened must be the first one closed.',
    solutions: {
      python: `def isPaired(text: str) -> bool:
    closing = {"(": ")", "[": "]", "{": "}"}
    expected = []
    for character in text:
        if character in closing:
            expected.append(closing[character])
        elif character in closing.values():
            if not expected or expected.pop() != character:
                return False
    return not expected`,
      cpp: `bool isPaired(string text) {
    map<char, char> closing = {{'(', ')'}, {'[', ']'}, {'{', '}'}};
    stack<char> expected;
    for (char character : text) {
        if (closing.count(character)) {
            expected.push(closing[character]);
        } else if (character == ')' || character == ']' || character == '}') {
            if (expected.empty() || expected.top() != character) return false;
            expected.pop();
        }
    }
    return expected.empty();
}`,
      java: `static boolean isPaired(String text) {
    Map<Character, Character> closing = Map.of('(', ')', '[', ']', '{', '}');
    Deque<Character> expected = new ArrayDeque<>();
    for (char character : text.toCharArray()) {
        if (closing.containsKey(character)) {
            expected.push(closing.get(character));
        } else if (closing.containsValue(character)) {
            if (expected.isEmpty() || expected.pop() != character) return false;
        }
    }
    return expected.isEmpty();
}`,
      javascript: `function isPaired(text) {
  const closing = { '(': ')', '[': ']', '{': '}' };
  const expected = [];
  for (const character of text) {
    if (closing[character]) {
      expected.push(closing[character]);
    } else if (')]}'.includes(character) && expected.pop() !== character) {
      return false;
    }
  }
  return expected.length === 0;
}`,
    },
  },
  {
    title: 'Darts',
    topic: 'Numbers',
    name: 'dartScore',
    params: [['x', 'double'], ['y', 'double']],
    returns: 'int',
    text: `A dartboard has three circles centred on (0, 0).
A dart in the inner circle, with radius 1, scores 10.
In the middle circle, with radius 5, it scores 5.
In the outer circle, with radius 10, it scores 1.
A dart exactly on a line counts as inside that circle, and one outside the board scores 0. Return the score for a dart at (x, y).`,
    tests: [
      { args: [0, 0], result: 10 },
      { args: [-9, 9], result: 0 },
      { args: [0, 10], result: 1 },
      { args: [-5, 0], result: 5 },
      { args: [0, -1], result: 10 },
      { args: [0.8, -0.8], result: 5 },
      { args: [-3.6, -3.6], result: 1 },
    ],
    hint: 'Find the distance from the centre with Pythagoras, then check the smallest circle first.',
    solutions: {
      python: `def dartScore(x: float, y: float) -> int:
    distance = (x * x + y * y) ** 0.5
    if distance <= 1:
        return 10
    if distance <= 5:
        return 5
    if distance <= 10:
        return 1
    return 0`,
      cpp: `int dartScore(double x, double y) {
    double distance = sqrt(x * x + y * y);
    if (distance <= 1) return 10;
    if (distance <= 5) return 5;
    if (distance <= 10) return 1;
    return 0;
}`,
      java: `static int dartScore(double x, double y) {
    double distance = Math.sqrt(x * x + y * y);
    if (distance <= 1) return 10;
    if (distance <= 5) return 5;
    if (distance <= 10) return 1;
    return 0;
}`,
      javascript: `function dartScore(x, y) {
  const distance = Math.sqrt(x * x + y * y);
  if (distance <= 1) return 10;
  if (distance <= 5) return 5;
  if (distance <= 10) return 1;
  return 0;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Parity Bit',
    topic: 'Bits',
    name: 'addParity',
    params: [['bits', 'string']],
    returns: 'string',
    text: `A serial link can add one parity bit to each message, so that the receiver notices when a single bit was flipped.
With even parity, the extra bit makes the total number of 1s even.
Return the string of bits with its parity bit added at the end.`,
    tests: [
      { args: ['1101001'], result: '11010010' },
      { args: ['1000000'], result: '10000001' },
      { args: ['0000000'], result: '00000000' },
      { args: ['1110000'], result: '11100001' },
      { args: ['1'], result: '11' },
      { args: ['1111'], result: '11110' },
    ],
    hint: 'Count the 1s, then look at whether the count is odd.',
    solutions: {
      python: `def addParity(bits: str) -> str:
    return bits + str(bits.count("1") % 2)`,
      cpp: `string addParity(string bits) {
    int ones = 0;
    for (char bit : bits) {
        if (bit == '1') ones++;
    }
    return bits + to_string(ones % 2);
}`,
      java: `static String addParity(String bits) {
    int ones = 0;
    for (char bit : bits.toCharArray()) {
        if (bit == '1') ones++;
    }
    return bits + (ones % 2);
}`,
      javascript: `function addParity(bits) {
  let ones = 0;
  for (const bit of bits) {
    if (bit === '1') ones++;
  }
  return bits + (ones % 2);
}`,
    },
  },
  {
    title: 'ISBN Check',
    topic: 'Codes',
    name: 'isValidIsbn',
    params: [['isbn', 'string']],
    returns: 'bool',
    text: `An old book number has 10 characters: 9 digits, then a check character that is a digit or an X, which means 10. There may be hyphens, which you can ignore.
Multiply the first by 10, the second by 9, the third by 8, and so on down to 1, and add it all up. The book number is valid if the sum can be divided by 11.
Anything that does not fit this pattern is not valid. Return true or false.`,
    tests: [
      { args: ['3-598-21508-8'], result: true },
      { args: ['3-598-21508-9'], result: false },
      { args: ['3-598-21507-X'], result: true },
      { args: ['3-598-21507-A'], result: false },
      { args: ['3-598-2X507-9'], result: false },
      { args: ['3598215088'], result: true },
      { args: ['359821507'], result: false },
      { args: ['3598215078X'], result: false },
    ],
    hint: 'Take out the hyphens and check the length first, and allow an X only in the last place.',
    solutions: {
      python: `def isValidIsbn(isbn: str) -> bool:
    text = isbn.replace("-", "")
    if len(text) != 10:
        return False
    total = 0
    for i, character in enumerate(text):
        if character == "X" and i == 9:
            value = 10
        elif character.isdigit():
            value = int(character)
        else:
            return False
        total += value * (10 - i)
    return total % 11 == 0`,
      cpp: `bool isValidIsbn(string isbn) {
    int sum = 0;
    int count = 0;
    for (char character : isbn) {
        if (character == '-') continue;
        int value;
        if (isdigit(character)) value = character - '0';
        else if (character == 'X' && count == 9) value = 10;
        else return false;
        sum += value * (10 - count);
        count++;
    }
    return count == 10 && sum % 11 == 0;
}`,
      java: `static boolean isValidIsbn(String isbn) {
    int sum = 0;
    int count = 0;
    for (char character : isbn.replace("-", "").toCharArray()) {
        int value;
        if (Character.isDigit(character)) value = character - '0';
        else if (character == 'X' && count == 9) value = 10;
        else return false;
        sum += value * (10 - count);
        count++;
    }
    return count == 10 && sum % 11 == 0;
}`,
      javascript: `function isValidIsbn(isbn) {
  const text = isbn.replaceAll('-', '');
  if (!/^[0-9]{9}[0-9X]$/.test(text)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const value = text[i] === 'X' ? 10 : Number(text[i]);
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}`,
    },
  },
  {
    title: 'Queen Attack',
    topic: 'Lists',
    name: 'canAttack',
    params: [['white', 'int[]'], ['black', 'int[]']],
    returns: 'bool',
    text: `Two queens stand on a chessboard, each at a [row, column]. A queen can attack anything in the same row, the same column or on the same diagonal.
Return true if the queens can attack each other. They are never on the same square.`,
    tests: [
      { args: [[2, 4], [6, 6]], result: false },
      { args: [[2, 4], [2, 6]], result: true },
      { args: [[4, 5], [2, 5]], result: true },
      { args: [[2, 2], [0, 4]], result: true },
      { args: [[2, 2], [1, 1]], result: true },
      { args: [[4, 1], [2, 5]], result: false },
    ],
    hint: 'On a diagonal, the distance in rows equals the distance in columns once you ignore the signs.',
    solutions: {
      python: `def canAttack(white: list[int], black: list[int]) -> bool:
    rows = abs(white[0] - black[0])
    columns = abs(white[1] - black[1])
    return rows == 0 or columns == 0 or rows == columns`,
      cpp: `bool canAttack(vector<int> white, vector<int> black) {
    int rows = abs(white[0] - black[0]);
    int columns = abs(white[1] - black[1]);
    return rows == 0 || columns == 0 || rows == columns;
}`,
      java: `static boolean canAttack(int[] white, int[] black) {
    int rows = Math.abs(white[0] - black[0]);
    int columns = Math.abs(white[1] - black[1]);
    return rows == 0 || columns == 0 || rows == columns;
}`,
      javascript: `function canAttack(white, black) {
  const rows = Math.abs(white[0] - black[0]);
  const columns = Math.abs(white[1] - black[1]);
  return rows === 0 || columns === 0 || rows === columns;
}`,
    },
  },
  {
    title: 'Resistor Colour Duo',
    topic: 'Electronics',
    name: 'bandValue',
    params: [['colours', 'string[]']],
    returns: 'int',
    text: `The first two bands of a resistor give a two-digit number. The colours, from 0 to 9, are:
black, brown, red, orange, yellow, green, blue, violet, grey, white.
Return the number for the first two colours in the list, and ignore any others. Brown then green is 15.`,
    tests: [
      { args: [['brown', 'black']], result: 10 },
      { args: [['yellow', 'violet']], result: 47 },
      { args: [['orange', 'orange']], result: 33 },
      { args: [['green', 'brown', 'orange']], result: 51 },
      { args: [['black', 'brown']], result: 1 },
    ],
    hint: 'The first band is worth ten times as much as the second.',
    solutions: {
      python: `def bandValue(colours: list[str]) -> int:
    order = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"]
    return order.index(colours[0]) * 10 + order.index(colours[1])`,
      cpp: `int bandValue(vector<string> colours) {
    vector<string> order = {"black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"};
    int first = find(order.begin(), order.end(), colours[0]) - order.begin();
    int second = find(order.begin(), order.end(), colours[1]) - order.begin();
    return first * 10 + second;
}`,
      java: `static int bandValue(String[] colours) {
    List<String> order = List.of("black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white");
    return order.indexOf(colours[0]) * 10 + order.indexOf(colours[1]);
}`,
      javascript: `function bandValue(colours) {
  const order = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white'];
  return order.indexOf(colours[0]) * 10 + order.indexOf(colours[1]);
}`,
    },
  },
  {
    title: 'Change of Base',
    topic: 'Numbers',
    name: 'rebase',
    params: [['digits', 'int[]'], ['oldBase', 'int'], ['newBase', 'int']],
    returns: 'int[]',
    text: `A number is given as a list of its digits in one base. Return its digits in another base.
For example, [1, 0, 1] in base 2 is 5, which in base 10 is [5]. In a large base one digit can be 10 or more, so 42 in base 16 is [2, 10].
There may be extra zeros at the front of the input, but never in your answer. Zero is [0].`,
    tests: [
      { args: [[1, 0, 1], 2, 10], result: [5] },
      { args: [[1, 1, 2, 0], 3, 16], result: [2, 10] },
      { args: [[5], 10, 2], result: [1, 0, 1] },
      { args: [[4, 2], 10, 2], result: [1, 0, 1, 0, 1, 0] },
      { args: [[3, 46, 60], 97, 73], result: [6, 10, 45] },
      { args: [[0, 6, 0], 7, 10], result: [4, 2] },
      { args: [[0, 0, 0], 10, 2], result: [0] },
    ],
    hint: 'First turn the digits into an ordinary number, then collect remainders in the new base.',
    solutions: {
      python: `def rebase(digits: list[int], oldBase: int, newBase: int) -> list[int]:
    value = 0
    for digit in digits:
        value = value * oldBase + digit
    result = [value % newBase]
    while value >= newBase:
        value //= newBase
        result.insert(0, value % newBase)
    return result`,
      cpp: `vector<int> rebase(vector<int> digits, int oldBase, int newBase) {
    int value = 0;
    for (int digit : digits) {
        value = value * oldBase + digit;
    }
    vector<int> result = {value % newBase};
    while (value >= newBase) {
        value /= newBase;
        result.insert(result.begin(), value % newBase);
    }
    return result;
}`,
      java: `static int[] rebase(int[] digits, int oldBase, int newBase) {
    int value = 0;
    for (int digit : digits) {
        value = value * oldBase + digit;
    }
    LinkedList<Integer> result = new LinkedList<>();
    result.addFirst(value % newBase);
    while (value >= newBase) {
        value /= newBase;
        result.addFirst(value % newBase);
    }
    return result.stream().mapToInt(i -> i).toArray();
}`,
      javascript: `function rebase(digits, oldBase, newBase) {
  let value = 0;
  for (const digit of digits) {
    value = value * oldBase + digit;
  }
  const result = [value % newBase];
  while (value >= newBase) {
    value = Math.floor(value / newBase);
    result.unshift(value % newBase);
  }
  return result;
}`,
    },
  },
  {
    title: 'Count the Ones',
    topic: 'Bits',
    name: 'countOnes',
    params: [['number', 'int']],
    returns: 'int',
    text: `Return how many 1s there are when the number is written in binary.
For example, 89 is 1011001 in binary, so it has 4.`,
    tests: [
      { args: [16], result: 1 },
      { args: [89], result: 4 },
      { args: [0], result: 0 },
      { args: [2000000000], result: 13 },
    ],
    hint: 'The remainder after dividing by 2 is the last bit, and halving the number drops that bit.',
    solutions: {
      python: `def countOnes(number: int) -> int:
    ones = 0
    while number > 0:
        ones += number % 2
        number //= 2
    return ones`,
      cpp: `int countOnes(int number) {
    int ones = 0;
    while (number > 0) {
        ones += number % 2;
        number /= 2;
    }
    return ones;
}`,
      java: `static int countOnes(int number) {
    int ones = 0;
    while (number > 0) {
        ones += number % 2;
        number /= 2;
    }
    return ones;
}`,
      javascript: `function countOnes(number) {
  let ones = 0;
  while (number > 0) {
    ones += number % 2;
    number = Math.floor(number / 2);
  }
  return ones;
}`,
    },
  },
  {
    title: 'Luhn Check',
    topic: 'Codes',
    name: 'isValidLuhn',
    params: [['number', 'string']],
    returns: 'bool',
    text: `Card numbers have a built-in check against typing mistakes. Take out the spaces, then double every second digit, starting with the second from the right. If doubling gives more than 9, subtract 9.
Add up all the digits. The number is valid if the sum can be divided by 10.
A number with only one digit, or with anything besides digits and spaces, is not valid. Return true or false.`,
    tests: [
      { args: ['055 444 285'], result: true },
      { args: ['055 444 286'], result: false },
      { args: ['0'], result: false },
      { args: ['59'], result: true },
      { args: ['8273 1232 7352 0569'], result: false },
      { args: ['055-444-285'], result: false },
      { args: ['0000 0'], result: true },
      { args: ['059a'], result: false },
    ],
    hint: 'Loop from the last digit to the first, and double when your distance from the end is odd.',
    solutions: {
      python: `def isValidLuhn(number: str) -> bool:
    digits = number.replace(" ", "")
    if len(digits) < 2 or not digits.isdigit():
        return False
    total = 0
    for i, character in enumerate(reversed(digits)):
        digit = int(character)
        if i % 2 == 1:
            digit *= 2
        if digit > 9:
            digit -= 9
        total += digit
    return total % 10 == 0`,
      cpp: `bool isValidLuhn(string number) {
    int sum = 0;
    int count = 0;
    for (int i = (int) number.size() - 1; i >= 0; i--) {
        if (number[i] == ' ') continue;
        if (!isdigit(number[i])) return false;
        int digit = number[i] - '0';
        if (count % 2 == 1) digit *= 2;
        if (digit > 9) digit -= 9;
        sum += digit;
        count++;
    }
    return count > 1 && sum % 10 == 0;
}`,
      java: `static boolean isValidLuhn(String number) {
    int sum = 0;
    int count = 0;
    for (int i = number.length() - 1; i >= 0; i--) {
        char character = number.charAt(i);
        if (character == ' ') continue;
        if (!Character.isDigit(character)) return false;
        int digit = character - '0';
        if (count % 2 == 1) digit *= 2;
        if (digit > 9) digit -= 9;
        sum += digit;
        count++;
    }
    return count > 1 && sum % 10 == 0;
}`,
      javascript: `function isValidLuhn(number) {
  const digits = number.replaceAll(' ', '');
  if (!/^[0-9][0-9]+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) digit *= 2;
    if (digit > 9) digit -= 9;
    sum += digit;
  }
  return sum % 10 === 0;
}`,
    },
  },
  {
    title: 'Collatz Conjecture',
    topic: 'Numbers',
    name: 'collatz',
    params: [['number', 'int']],
    returns: 'int',
    text: `Start with a positive whole number. If it is even, halve it. If it is odd, multiply it by 3 and add 1. Repeat until you reach 1.
Return how many steps it takes. From 12 the numbers are 6, 3, 10, 5, 16, 8, 4, 2, 1, which is 9 steps.`,
    tests: [
      { args: [12], result: 9 },
      { args: [16], result: 4 },
      { args: [1], result: 0 },
      { args: [1000000], result: 152 },
    ],
    hint: 'A while loop fits well, because you do not know the number of steps in advance.',
    solutions: {
      python: `def collatz(number: int) -> int:
    steps = 0
    while number != 1:
        number = number // 2 if number % 2 == 0 else number * 3 + 1
        steps += 1
    return steps`,
      cpp: `int collatz(int number) {
    int steps = 0;
    while (number != 1) {
        number = number % 2 == 0 ? number / 2 : number * 3 + 1;
        steps++;
    }
    return steps;
}`,
      java: `static int collatz(int number) {
    int steps = 0;
    while (number != 1) {
        number = number % 2 == 0 ? number / 2 : number * 3 + 1;
        steps++;
    }
    return steps;
}`,
      javascript: `function collatz(number) {
  let steps = 0;
  while (number !== 1) {
    number = number % 2 === 0 ? number / 2 : number * 3 + 1;
    steps++;
  }
  return steps;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Noisy Channel',
    topic: 'Bits',
    name: 'repair',
    params: [['received', 'string']],
    returns: 'string',
    text: `To survive noise, a radio sends every bit three times: "10" goes out as "111000".
At most one bit in each group of three gets flipped on the way, so the value seen most often in the group is the right one.
Take the received string and return the original bits.`,
    tests: [
      { args: ['111000'], result: '10' },
      { args: ['101000'], result: '10' },
      { args: ['010'], result: '0' },
      { args: ['011'], result: '1' },
      { args: [''], result: '' },
      { args: ['110001100111'], result: '1001' },
    ],
    hint: 'Go through the string three characters at a time and count the 1s in each group.',
    solutions: {
      python: `def repair(received: str) -> str:
    bits = ""
    for i in range(0, len(received), 3):
        ones = received[i:i + 3].count("1")
        bits += "1" if ones >= 2 else "0"
    return bits`,
      cpp: `string repair(string received) {
    string bits;
    for (size_t i = 0; i < received.size(); i += 3) {
        int ones = (received[i] == '1') + (received[i + 1] == '1') + (received[i + 2] == '1');
        bits += ones >= 2 ? '1' : '0';
    }
    return bits;
}`,
      java: `static String repair(String received) {
    String bits = "";
    for (int i = 0; i < received.length(); i += 3) {
        int ones = 0;
        for (int j = i; j < i + 3; j++) {
            if (received.charAt(j) == '1') ones++;
        }
        bits += ones >= 2 ? "1" : "0";
    }
    return bits;
}`,
      javascript: `function repair(received) {
  let bits = '';
  for (let i = 0; i < received.length; i += 3) {
    const ones = Number(received[i]) + Number(received[i + 1]) + Number(received[i + 2]);
    bits += ones >= 2 ? '1' : '0';
  }
  return bits;
}`,
    },
  },
  {
    title: 'Hamming Distance',
    topic: 'Codes',
    name: 'hamming',
    params: [['a', 'string'], ['b', 'string']],
    returns: 'int',
    text: `The Hamming distance is the number of positions where two strings of the same length differ. It is used to measure errors in DNA and in digital signals.
Return the distance between a and b.`,
    tests: [
      { args: ['GGACTGAAATCTG', 'GGACTGAAATCTG'], result: 0 },
      { args: ['GGACGGATTCTG', 'AGGACGGATTCT'], result: 9 },
      { args: ['', ''], result: 0 },
      { args: ['A', 'A'], result: 0 },
      { args: ['G', 'T'], result: 1 },
    ],
    hint: 'One loop over the positions is enough, comparing a[i] with b[i].',
    solutions: {
      python: `def hamming(a: str, b: str) -> int:
    distance = 0
    for i in range(len(a)):
        if a[i] != b[i]:
            distance += 1
    return distance`,
      cpp: `int hamming(string a, string b) {
    int distance = 0;
    for (size_t i = 0; i < a.size(); i++) {
        if (a[i] != b[i]) distance++;
    }
    return distance;
}`,
      java: `static int hamming(String a, String b) {
    int distance = 0;
    for (int i = 0; i < a.length(); i++) {
        if (a.charAt(i) != b.charAt(i)) distance++;
    }
    return distance;
}`,
      javascript: `function hamming(a, b) {
  let distance = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) distance++;
  }
  return distance;
}`,
    },
  },
  {
    title: 'Largest Series Product',
    topic: 'Numbers',
    name: 'largestProduct',
    params: [['digits', 'string'], ['span', 'int']],
    returns: 'int',
    text: `Look at every run of neighbouring digits that is span digits long, and multiply the digits of each run together. Return the largest product.
For "63915" and 3, the runs are 639, 391 and 915. Their products are 162, 27 and 45, so the answer is 162.`,
    tests: [
      { args: ['29', 2], result: 18 },
      { args: ['576802143', 2], result: 48 },
      { args: ['0123456789', 3], result: 504 },
      { args: ['1027839564', 3], result: 270 },
      { args: ['0123456789', 5], result: 15120 },
      { args: ['0000', 2], result: 0 },
      { args: ['99099', 3], result: 0 },
    ],
    hint: 'Use two loops: one for where the run starts and one for the digits in it.',
    solutions: {
      python: `def largestProduct(digits: str, span: int) -> int:
    largest = 0
    for start in range(len(digits) - span + 1):
        product = 1
        for digit in digits[start:start + span]:
            product *= int(digit)
        largest = max(largest, product)
    return largest`,
      cpp: `int largestProduct(string digits, int span) {
    int largest = 0;
    for (int start = 0; start + span <= (int) digits.size(); start++) {
        int product = 1;
        for (int i = start; i < start + span; i++) {
            product *= digits[i] - '0';
        }
        largest = max(largest, product);
    }
    return largest;
}`,
      java: `static int largestProduct(String digits, int span) {
    int largest = 0;
    for (int start = 0; start + span <= digits.length(); start++) {
        int product = 1;
        for (int i = start; i < start + span; i++) {
            product *= digits.charAt(i) - '0';
        }
        largest = Math.max(largest, product);
    }
    return largest;
}`,
      javascript: `function largestProduct(digits, span) {
  let largest = 0;
  for (let start = 0; start + span <= digits.length; start++) {
    let product = 1;
    for (let i = start; i < start + span; i++) {
      product *= Number(digits[i]);
    }
    largest = Math.max(largest, product);
  }
  return largest;
}`,
    },
  },
  {
    title: 'Complex Multiplication',
    topic: 'Electronics',
    name: 'multiply',
    params: [['a', 'int[]'], ['b', 'int[]']],
    returns: 'int[]',
    text: `AC circuits use complex numbers. Here, a + bi is written as the list [a, b], so [3, 4] means 3 + 4i.
Multiply two complex numbers and return the answer as a list too. Remember that i times i is -1.`,
    tests: [
      { args: [[1, 2], [3, 4]], result: [-5, 10] },
      { args: [[0, 1], [0, 1]], result: [-1, 0] },
      { args: [[1, 0], [2, 0]], result: [2, 0] },
      { args: [[0, 1], [0, 2]], result: [-2, 0] },
    ],
    hint: 'Expand (a + bi)(c + di) on paper first, then collect the parts with and without i.',
    solutions: {
      python: `def multiply(a: list[int], b: list[int]) -> list[int]:
    return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]`,
      cpp: `vector<int> multiply(vector<int> a, vector<int> b) {
    return {a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]};
}`,
      java: `static int[] multiply(int[] a, int[] b) {
    return new int[] {a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]};
}`,
      javascript: `function multiply(a, b) {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}`,
    },
  },
  {
    title: 'Bob',
    topic: 'Text',
    name: 'bobReplies',
    params: [['message', 'string']],
    returns: 'string',
    text: `Bob is a teenager with only five replies. Ignore spaces at the start and end of the message. Then he says:
"Fine. Be that way!" if there is nothing left.
"Calm down, I know what I'm doing!" if you yell a question at him.
"Whoa, chill out!" if you yell anything else.
"Sure." if you ask any other question.
"Whatever." to everything else.
A question ends with a question mark. Yelling has at least one letter, and all its letters are capitals.`,
    tests: [
      { args: ['Can I borrow your soldering iron?'], result: 'Sure.' },
      { args: ['WATCH OUT!'], result: 'Whoa, chill out!' },
      { args: ["WHAT'S GOING ON?"], result: "Calm down, I know what I'm doing!" },
      { args: ['          '], result: 'Fine. Be that way!' },
      { args: ['Hi there!'], result: 'Whatever.' },
      { args: ['4?'], result: 'Sure.' },
      { args: ['1, 2, 3 GO!'], result: 'Whoa, chill out!' },
      { args: ['Okay if like my  spacebar  quite a bit?   '], result: 'Sure.' },
    ],
    hint: 'A message is yelled if putting it all in capitals changes nothing, but putting it all in small letters does.',
    solutions: {
      python: `def bobReplies(message: str) -> str:
    text = message.strip()
    question = text.endswith("?")
    yelling = text.isupper()
    if text == "":
        return "Fine. Be that way!"
    if yelling and question:
        return "Calm down, I know what I'm doing!"
    if yelling:
        return "Whoa, chill out!"
    return "Sure." if question else "Whatever."`,
      cpp: `string bobReplies(string message) {
    bool hasCapital = false, hasSmall = false;
    char last = ' ';
    for (char character : message) {
        if (isupper(character)) hasCapital = true;
        if (islower(character)) hasSmall = true;
        if (character != ' ') last = character;
    }
    bool yelling = hasCapital && !hasSmall;
    if (last == ' ') return "Fine. Be that way!";
    if (yelling && last == '?') return "Calm down, I know what I'm doing!";
    if (yelling) return "Whoa, chill out!";
    return last == '?' ? "Sure." : "Whatever.";
}`,
      java: `static String bobReplies(String message) {
    String text = message.trim();
    boolean question = text.endsWith("?");
    boolean yelling = text.equals(text.toUpperCase()) && !text.equals(text.toLowerCase());
    if (text.isEmpty()) return "Fine. Be that way!";
    if (yelling && question) return "Calm down, I know what I'm doing!";
    if (yelling) return "Whoa, chill out!";
    return question ? "Sure." : "Whatever.";
}`,
      javascript: `function bobReplies(message) {
  const text = message.trim();
  const question = text.endsWith('?');
  const yelling = text === text.toUpperCase() && text !== text.toLowerCase();
  if (text === '') return 'Fine. Be that way!';
  if (yelling && question) return "Calm down, I know what I'm doing!";
  if (yelling) return 'Whoa, chill out!';
  return question ? 'Sure.' : 'Whatever.';
}`,
    },
  },
  {
    title: 'Space Age',
    topic: 'Numbers',
    name: 'ageOn',
    params: [['planet', 'string'], ['seconds', 'int']],
    returns: 'double',
    text: `Someone's age is given in seconds. Return their age in years on another planet, rounded to 2 decimals.
One Earth year is 31,557,600 seconds. In Earth years, one year lasts this long on each planet:
Mercury 0.2408467, Venus 0.61519726, Earth 1, Mars 1.8808158, Jupiter 11.862615, Saturn 29.447498, Uranus 84.016846, Neptune 164.79132.
To round x to 2 decimals, multiply it by 100, round to a whole number, and divide by 100.`,
    tests: [
      { args: ['Earth', 1000000000], result: 31.69 },
      { args: ['Mercury', 2134835688], result: 280.88 },
      { args: ['Venus', 189839836], result: 9.78 },
      { args: ['Mars', 2129871239], result: 35.88 },
      { args: ['Jupiter', 901876382], result: 2.41 },
      { args: ['Saturn', 2000000000], result: 2.15 },
      { args: ['Uranus', 1210123456], result: 0.46 },
      { args: ['Neptune', 1821023456], result: 0.35 },
    ],
    hint: 'Divide by the seconds in an Earth year first, then by the length of a year on that planet.',
    solutions: {
      python: `def ageOn(planet: str, seconds: int) -> float:
    periods = {
        "Mercury": 0.2408467,
        "Venus": 0.61519726,
        "Earth": 1,
        "Mars": 1.8808158,
        "Jupiter": 11.862615,
        "Saturn": 29.447498,
        "Uranus": 84.016846,
        "Neptune": 164.79132,
    }
    return round(seconds / 31557600 / periods[planet], 2)`,
      cpp: `double ageOn(string planet, int seconds) {
    map<string, double> periods = {
        {"Mercury", 0.2408467}, {"Venus", 0.61519726}, {"Earth", 1}, {"Mars", 1.8808158},
        {"Jupiter", 11.862615}, {"Saturn", 29.447498}, {"Uranus", 84.016846}, {"Neptune", 164.79132},
    };
    double years = seconds / 31557600.0 / periods[planet];
    return round(years * 100) / 100;
}`,
      java: `static double ageOn(String planet, int seconds) {
    Map<String, Double> periods = Map.of(
        "Mercury", 0.2408467, "Venus", 0.61519726, "Earth", 1.0, "Mars", 1.8808158,
        "Jupiter", 11.862615, "Saturn", 29.447498, "Uranus", 84.016846, "Neptune", 164.79132);
    double years = seconds / 31557600.0 / periods.get(planet);
    return Math.round(years * 100) / 100.0;
}`,
      javascript: `function ageOn(planet, seconds) {
  const periods = {
    Mercury: 0.2408467,
    Venus: 0.61519726,
    Earth: 1,
    Mars: 1.8808158,
    Jupiter: 11.862615,
    Saturn: 29.447498,
    Uranus: 84.016846,
    Neptune: 164.79132,
  };
  const years = seconds / 31557600 / periods[planet];
  return Math.round(years * 100) / 100;
}`,
    },
  },
  {
    // Ours, not from Exercism.
    title: 'Seven Segments',
    topic: 'Electronics',
    name: 'litSegments',
    params: [['display', 'string']],
    returns: 'int',
    text: `A seven-segment display lights this many segments for each digit from 0 to 9:
6, 2, 5, 5, 4, 5, 6, 3, 7, 6.
Return how many segments are lit for a string of digits. A colon, as in "12:30", lights 2 dots, so count it as 2.`,
    tests: [
      { args: ['1'], result: 2 },
      { args: ['12:30'], result: 20 },
      { args: [''], result: 0 },
      { args: ['8888'], result: 28 },
      { args: ['0123456789'], result: 49 },
      { args: ['07:41'], result: 17 },
    ],
    hint: 'Keep the ten counts in an array and use each digit as the index.',
    solutions: {
      python: `def litSegments(display: str) -> int:
    counts = [6, 2, 5, 5, 4, 5, 6, 3, 7, 6]
    total = 0
    for character in display:
        total += 2 if character == ":" else counts[int(character)]
    return total`,
      cpp: `int litSegments(string display) {
    vector<int> counts = {6, 2, 5, 5, 4, 5, 6, 3, 7, 6};
    int total = 0;
    for (char character : display) {
        total += character == ':' ? 2 : counts[character - '0'];
    }
    return total;
}`,
      java: `static int litSegments(String display) {
    int[] counts = {6, 2, 5, 5, 4, 5, 6, 3, 7, 6};
    int total = 0;
    for (char character : display.toCharArray()) {
        total += character == ':' ? 2 : counts[character - '0'];
    }
    return total;
}`,
      javascript: `function litSegments(display) {
  const counts = [6, 2, 5, 5, 4, 5, 6, 3, 7, 6];
  let total = 0;
  for (const character of display) {
    total += character === ':' ? 2 : counts[character];
  }
  return total;
}`,
    },
  },
  {
    title: 'Reverse a String',
    topic: 'Text',
    name: 'reverseText',
    params: [['text', 'string']],
    returns: 'string',
    text: 'Return the text backwards. For example, "stressed" becomes "desserts".',
    tests: [
      { args: ['robot'], result: 'tobor' },
      { args: ['Ramen'], result: 'nemaR' },
      { args: [''], result: '' },
      { args: ["I'm hungry!"], result: "!yrgnuh m'I" },
      { args: ['racecar'], result: 'racecar' },
    ],
    hint: 'Build a new string, adding each character to the front of it.',
    solutions: {
      python: `def reverseText(text: str) -> str:
    result = ""
    for character in text:
        result = character + result
    return result`,
      cpp: `string reverseText(string text) {
    string result;
    for (char character : text) {
        result = character + result;
    }
    return result;
}`,
      java: `static String reverseText(String text) {
    String result = "";
    for (char character : text.toCharArray()) {
        result = character + result;
    }
    return result;
}`,
      javascript: `function reverseText(text) {
  let result = '';
  for (const character of text) {
    result = character + result;
  }
  return result;
}`,
    },
  },
  {
    title: 'Secret Handshake',
    topic: 'Bits',
    name: 'handshake',
    params: [['number', 'int']],
    returns: 'string[]',
    text: `A number from 0 to 31 stands for a secret handshake. Look at its binary digits, starting from the right:
1 means "wink".
2 means "double blink".
4 means "close your eyes".
8 means "jump".
If the 16 bit is on, reverse the order of the actions.
Return the list of actions.`,
    tests: [
      { args: [3], result: ['wink', 'double blink'] },
      { args: [19], result: ['double blink', 'wink'] },
      { args: [8], result: ['jump'] },
      { args: [24], result: ['jump'] },
      { args: [16], result: [] },
      { args: [15], result: ['wink', 'double blink', 'close your eyes', 'jump'] },
      { args: [31], result: ['jump', 'close your eyes', 'double blink', 'wink'] },
    ],
    hint: 'The & operator tells you whether a bit is on: number & 4 is 0 when the 4 bit is off.',
    solutions: {
      python: `def handshake(number: int) -> list[str]:
    actions = ["wink", "double blink", "close your eyes", "jump"]
    result = []
    for i in range(4):
        if number & (1 << i):
            result.append(actions[i])
    if number & 16:
        result.reverse()
    return result`,
      cpp: `vector<string> handshake(int number) {
    vector<string> actions = {"wink", "double blink", "close your eyes", "jump"};
    vector<string> result;
    for (int i = 0; i < 4; i++) {
        if (number & (1 << i)) result.push_back(actions[i]);
    }
    if (number & 16) reverse(result.begin(), result.end());
    return result;
}`,
      java: `static String[] handshake(int number) {
    String[] actions = {"wink", "double blink", "close your eyes", "jump"};
    List<String> result = new ArrayList<>();
    for (int i = 0; i < 4; i++) {
        if ((number & (1 << i)) != 0) result.add(actions[i]);
    }
    if ((number & 16) != 0) Collections.reverse(result);
    return result.toArray(new String[0]);
}`,
      javascript: `function handshake(number) {
  const actions = ['wink', 'double blink', 'close your eyes', 'jump'];
  const result = [];
  for (let i = 0; i < 4; i++) {
    if (number & (1 << i)) result.push(actions[i]);
  }
  return number & 16 ? result.reverse() : result;
}`,
    },
  },
];

export default codingProblems;
