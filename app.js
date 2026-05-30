// ── LANGUAGE → FILE EXTENSION MAP ───────────────────────
const extMap = {
  Python: 'py', JavaScript: 'js', TypeScript: 'ts', Java: 'java',
  'C++': 'cpp', 'C#': 'cs', C: 'c', Go: 'go', Rust: 'rs',
  Swift: 'swift', Kotlin: 'kt', PHP: 'php', Ruby: 'rb',
  Scala: 'scala', R: 'r', MATLAB: 'm', Perl: 'pl',
  Haskell: 'hs', Lua: 'lua', Dart: 'dart', Elixir: 'ex',
  'F#': 'fs', Clojure: 'clj', 'Objective-C': 'm', 'Visual Basic': 'vb'
};

// ── EXAMPLE SNIPPETS ─────────────────────────────────────
const examples = {
  Python: [
    'def fibonacci(n):',
    '    if n <= 1:',
    '        return n',
    '    return fibonacci(n-1) + fibonacci(n-2)',
    '',
    'for i in range(10):',
    '    print("fib(" + str(i) + ") = " + str(fibonacci(i)))'
  ].join('\n'),

  JavaScript: [
    'function fibonacci(n) {',
    '  if (n <= 1) return n;',
    '  return fibonacci(n - 1) + fibonacci(n - 2);',
    '}',
    '',
    'for (let i = 0; i < 10; i++) {',
    '  console.log("fib(" + i + ") = " + fibonacci(i));',
    '}'
  ].join('\n'),

  Java: [
    'public class Fibonacci {',
    '  public static int fib(int n) {',
    '    if (n <= 1) return n;',
    '    return fib(n-1) + fib(n-2);',
    '  }',
    '  public static void main(String[] args) {',
    '    for (int i = 0; i < 10; i++)',
    '      System.out.println("fib(" + i + ") = " + fib(i));',
    '  }',
    '}'
  ].join('\n'),

  'C++': [
    '#include <iostream>',
    'using namespace std;',
    'int fibonacci(int n) {',
    '  if (n <= 1) return n;',
    '  return fibonacci(n-1) + fibonacci(n-2);',
    '}',
    'int main() {',
    '  for (int i = 0; i < 10; i++)',
    '    cout << "fib(" << i << ") = " << fibonacci(i) << endl;',
    '  return 0;',
    '}'
  ].join('\n')
};

// ── STATE ────────────────────────────────────────────────
let conversions = 0;

// ── HELPERS ──────────────────────────────────────────────
function ext(lang) { return extMap[lang] || 'txt'; }

function updateLineNums(textarea, numId) {
  const lines = textarea.value.split('\n').length;
  const el = document.getElementById(numId);
  const nums = [];
  for (let i = 1; i <= lines; i++) nums.push(i);
  el.innerHTML = nums.join('<br>');
}

function updateStats() {
  const src = document.getElementById('srcCode').value;
  const lines = src.length > 0 ? src.split('\n').length : 0;
  const sl = document.getElementById('srcLang').value;
  document.getElementById('lineCount').textContent = lines;
  document.getElementById('srcInfo').textContent = lines + ' lines · ' + sl;
  document.getElementById('srcLabel').textContent = 'source.' + ext(sl);
}

function updateTargetInfo(code) {
  const tl = document.getElementById('tgtLang').value;
  const lines = code ? code.split('\n').length : 0;
  document.getElementById('tgtInfo').textContent = lines + ' lines · ' + tl;
  document.getElementById('tgtLabel').textContent = 'output.' + ext(tl);
  const ta = document.getElementById('tgtCode');
  if (ta) updateLineNums(ta, 'tgtLineNums');
}

function showError(msg) {
  document.getElementById('errorBar').style.display = 'flex';
  document.getElementById('errorMsg').textContent = msg;
}

function hideError() {
  document.getElementById('errorBar').style.display = 'none';
}

function showConverting() {
  document.getElementById('tgtWrap').innerHTML =
    '<div class="converting-overlay">' +
      '<div class="pulse-ring">⚡</div>' +
      '<div class="converting-text">Converting code...</div>' +
    '</div>';
  const st = document.getElementById('tgtStatus');
  st.textContent = '● converting...';
  st.className = '';
  st.style.color = '#f59e0b';
}

function restoreTargetPanel(code) {
  document.getElementById('tgtWrap').innerHTML =
    '<div class="line-nums" id="tgtLineNums">1</div>' +
    '<textarea class="code-area" id="tgtCode" placeholder="// Converted code will appear here..." readonly></textarea>';
  const ta = document.getElementById('tgtCode');
  ta.value = code || '';
  updateLineNums(ta, 'tgtLineNums');
  const st = document.getElementById('tgtStatus');
  if (code) {
    st.textContent = '● success';
    st.className = 'status-ok';
    st.style.color = '';
  } else {
    st.textContent = '● awaiting';
    st.className = 'status-ok';
    st.style.color = '';
  }
  updateTargetInfo(code);
}

// ── CORE: CALL BACKEND PROXY ─────────────────────────────
async function callProxy(sourceCode, srcLang, tgtLang) {
  const prompt =
    'Convert the following ' + srcLang + ' code to ' + tgtLang + '. ' +
    'Return ONLY the converted code with no explanation, no markdown, no backticks:\n\n' +
    sourceCode;

  // Calls our local Node.js proxy server (server.js)
  const response = await fetch('http://localhost:3000/convert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: prompt })
  });

  if (!response.ok) {
    const err = await response.json().catch(function() { return {}; });
    throw new Error(err.error || 'Server error: ' + response.status);
  }

  const data = await response.json();
  return data.result || '';
}

// ── MAIN CONVERT ─────────────────────────────────────────
async function convertCode() {
  hideError();
  const src = document.getElementById('srcCode').value.trim();
  const sl  = document.getElementById('srcLang').value;
  const tl  = document.getElementById('tgtLang').value;

  if (!src) {
    showError('Please enter some source code to convert.');
    return;
  }

  const btn = document.getElementById('convertBtn');
  btn.disabled = true;
  btn.innerHTML = '<div class="spinner"></div> Converting...';
  showConverting();

  try {
    const converted = await callProxy(src, sl, tl);
    restoreTargetPanel(converted);
    conversions++;
    document.getElementById('convCount').textContent = conversions;
  } catch (err) {
    restoreTargetPanel('');
    showError('Conversion failed: ' + err.message);
    const st = document.getElementById('tgtStatus');
    st.textContent = '● error';
    st.style.color = '#ef4444';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>⚡</span> Convert';
  }
}

// ── SWAP ─────────────────────────────────────────────────
function swapLanguages() {
  const sl = document.getElementById('srcLang');
  const tl = document.getElementById('tgtLang');
  const tmp = sl.value;
  sl.value = tl.value;
  tl.value = tmp;

  const sc = document.getElementById('srcCode');
  const tc = document.getElementById('tgtCode');
  if (tc) {
    const tmpCode = sc.value;
    sc.value = tc.value;
    tc.value = tmpCode;
    updateLineNums(sc, 'srcLineNums');
    updateLineNums(tc, 'tgtLineNums');
    updateTargetInfo(tc.value);
  }
  updateStats();
}

// ── EDITOR ACTIONS ───────────────────────────────────────
function clearSource() {
  const sc = document.getElementById('srcCode');
  sc.value = '';
  updateLineNums(sc, 'srcLineNums');
  updateStats();
}

function loadExample() {
  const lang = document.getElementById('srcLang').value;
  const sc = document.getElementById('srcCode');
  sc.value = examples[lang] || '// Example ' + lang + ' code\n// Write your code here\n';
  updateLineNums(sc, 'srcLineNums');
  updateStats();
}

function copySource() {
  navigator.clipboard.writeText(document.getElementById('srcCode').value)
    .then(function() { alert('Source code copied!'); });
}

function copyTarget() {
  const el = document.getElementById('tgtCode');
  if (el && el.value) {
    navigator.clipboard.writeText(el.value)
      .then(function() { alert('Converted code copied!'); });
  } else {
    alert('Nothing to copy yet.');
  }
}

function downloadTarget() {
  const el = document.getElementById('tgtCode');
  if (!el || !el.value) { alert('Nothing to download yet.'); return; }
  const tl = document.getElementById('tgtLang').value;
  const blob = new Blob([el.value], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'output.' + ext(tl);
  a.click();
}

// ── INIT ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function() {
  var srcCode = document.getElementById('srcCode');
  var srcLang = document.getElementById('srcLang');
  var tgtLang = document.getElementById('tgtLang');

  updateLineNums(srcCode, 'srcLineNums');
  updateStats();

  srcLang.addEventListener('change', updateStats);
  tgtLang.addEventListener('change', function() {
    var tl = tgtLang.value;
    document.getElementById('tgtInfo').textContent = '0 lines · ' + tl;
    document.getElementById('tgtLabel').textContent = 'output.' + ext(tl);
  });
});