/**
 * Parse and return random string from spin syntax.
 * Example: "{Hi|Hello|Hey} there, how are {you|u}?"
 * 
 * Supports basic single-level spinning.
 */
exports.spinText = (text) => {
  if (!text) return text;
  
  // Regex matches anything inside { }
  // Replace each match with a randomly selected option
  return text.replace(/\{([^{}]+)\}/g, (match, contents) => {
    const options = contents.split('|');
    const randomIndex = Math.floor(Math.random() * options.length);
    return options[randomIndex];
  });
};
