const fallbackQuestions = [
  ['Which planet is famous for its bright rings?', 'Saturn', 'Mercury', 'Earth', 'Mars'],
  ['What do you call a group of kittens born together?', 'A litter', 'A flock', 'A school', 'A herd'],
  ['Which instrument has black and white keys?', 'Piano', 'Trumpet', 'Violin', 'Trombone'],
  ['How many sides does a hexagon have?', 'Six', 'Five', 'Seven', 'Eight'],
  ['What color do blue and yellow paint usually make together?', 'Green', 'Purple', 'Orange', 'Pink'],
  ['Which animal is known for its black-and-white stripes?', 'Zebra', 'Lion', 'Giraffe', 'Camel'],
  ['What is frozen water called?', 'Ice', 'Steam', 'Dew', 'Mist'],
  ['Which direction does the sun appear to rise from?', 'East', 'West', 'North', 'South'],
  ['Which fruit has a crown of stiff green leaves?', 'Pineapple', 'Pear', 'Cherry', 'Apricot'],
  ['What is the largest ocean on Earth?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
];

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const next = Math.floor(random() * (index + 1));
    [copy[index], copy[next]] = [copy[next], copy[index]];
  }
  return copy;
}

export function offlineQuiz(random = Math.random) {
  return shuffle(fallbackQuestions, random).slice(0, 5).map(([prompt, correct, ...incorrect]) => ({
    prompt, correct, options: shuffle([correct, ...incorrect], random),
  }));
}

function decode(value) {
  if (typeof value !== 'string' || value.length > 800) throw new Error('Invalid trivia text.');
  const bytes = Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim();
  if (!decoded) throw new Error('Empty trivia text.');
  return decoded;
}

export function parseTrivia(data, random = Math.random) {
  if (data?.response_code !== 0 || !Array.isArray(data.results)) return [];
  const questions = [];
  const seen = new Set();
  for (const item of data.results.slice(0, 5)) {
    try {
      if (!Array.isArray(item?.incorrect_answers) || item.incorrect_answers.length !== 3) continue;
      const prompt = decode(item.question);
      const correct = decode(item.correct_answer);
      const options = [correct, ...item.incorrect_answers.map(decode)];
      if (new Set(options).size !== 4 || seen.has(prompt)) continue;
      seen.add(prompt);
      questions.push({ prompt, correct, options: shuffle(options, random) });
    } catch {
      // An invalid upstream question should not take the whole quiz down.
    }
  }
  return questions.length === 5 ? questions : [];
}
