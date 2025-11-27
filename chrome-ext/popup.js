// popup.js
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btn');
  const txt = document.getElementById('txt');
  const out = document.getElementById('out');

  // small local heuristic: catches duplicate "be" verbs like "are is", "is are", "was were"
  function localCheck(text) {
    const dupBeRegex = /\b(am|is|are|was|were)\s+(am|is|are|was|were)\b/i;
    const m = text.match(dupBeRegex);
    if (m) {
      return {
        message: `Suspicious duplicate verb: "${m[0]}"`,
        suggestion: 'Remove one of the verbs (e.g., "You are eating rice").'
      };
    }
    return null;
  }

  btn.addEventListener('click', async () => {
    const text = txt.value.trim();
    if (!text) {
      out.textContent = 'Enter text first.';
      return;
    }

    // run local heuristic first
    const local = localCheck(text);
    if (local) {
      out.textContent = `Local check: ${local.message}\nSuggestion: ${local.suggestion}`;
      console.log('Local heuristic flagged:', local);
      return;
    }

    out.textContent = 'Checking...';

    try {
      // use auto detect to give the API the best shot
      const body = 'text=' + encodeURIComponent(text) + '&language=auto';
      const res = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
      });

      if (!res.ok) throw new Error('Network error: ' + res.status);

      const data = await res.json();
      console.log('LanguageTool response:', data); // open popup inspector to see this

      // If no matches, show the raw server response for debugging and a hint
      if (!data.matches || data.matches.length === 0) {
        out.textContent = 'No issues reported by LanguageTool.\n\n(Showing raw response for debugging — open console to inspect.)';
        // also append a short JSON preview so you can see language detection result (if any)
        try {
          const preview = {
            language: data.language && data.language.detectedLanguage,
            matchesLength: data.matches ? data.matches.length : 0
          };
          out.textContent += '\n\nPreview: ' + JSON.stringify(preview);
        } catch (_) {}
        return;
      }

      // Format matches nicely
      let output = '';
      data.matches.forEach(m => {
        const suggestion = m.replacements && m.replacements.length ? m.replacements[0].value : '(no suggestion)';
        output += `• ${m.message}\nContext: "${m.context?.text ?? text.substr(m.offset, m.length)}"\nSuggestion: ${suggestion}\n\n`;
      });
      out.textContent = output;
    } catch (err) {
      out.textContent = 'Error: ' + (err.message || err);
      console.error(err);
    }
  });
});
