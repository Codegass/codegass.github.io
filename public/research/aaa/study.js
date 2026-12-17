// The examples use one fictional Cart API so only the test structure changes.
const setup = ['arrange', '  Cart cart = new Cart();'];
const add = ['act', '  cart.add("book");'];
const check = ['assert', '  assertEquals(1, cart.size());'];
const examples = {
  classic: {
    steps: [setup, add, check],
    explanation: 'Start with an empty cart, add one book, then check that the cart contains one item.'
  },
  multiple: {
    steps: [setup, add, check, ['act', '  cart.add("pen");'], ['assert', '  assertEquals(2, cart.size());']],
    explanation: 'After checking the first addition, the test adds another item and checks again. The second action depends on the state left by the first.'
  },
  missing: {
    steps: [setup, add],
    explanation: 'The test ends after adding the book. If the cart silently drops the item, this test will still pass.'
  },
  early: {
    steps: [setup, ['assert', '  assertTrue(cart.isEmpty());'], add, check],
    explanation: 'The first assertion checks the starting state. If it fails, the test never reaches the add operation it was written to exercise.'
  }
};

const choices = document.querySelector('.choices');
const code = document.querySelector('#code');
const buttons = choices.querySelectorAll('button');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function showExample(key) {
  const { steps, explanation } = examples[key];
  const lines = [['', '@Test'], ['', 'void addBook() {'], ...steps, ['', '}']];
  buttons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.case === key));
  });
  code.replaceChildren(...lines.map(([role, text]) => {
    const row = document.createElement('span');
    row.className = ('line ' + role).trim();
    row.append(text);
    if (role) {
      const label = document.createElement('b');
      label.textContent = role[0].toUpperCase() + role.slice(1);
      row.append(label);
    }
    return row;
  }));
  document.querySelector('#explanation').textContent = explanation;
  if (!reducedMotion.matches && code.animate) {
    code.animate([{opacity: .6, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}], {duration: 230, easing: 'ease-out'});
  }
}
function exampleURL(key) {
  const url = new URL(location.href);
  if (key === 'classic') url.searchParams.delete('case');
  else url.searchParams.set('case', key);
  url.hash = 'example';
  return url;
}

function restoreExample() {
  const key = new URLSearchParams(location.search).get('case');
  showExample(Object.hasOwn(examples, key) ? key : 'classic');
}
buttons.forEach(button => button.addEventListener('click', () => {
  showExample(button.dataset.case);
  history.replaceState(null, '', exampleURL(button.dataset.case));
}));
restoreExample();
window.addEventListener('popstate', restoreExample);
choices.hidden = false;

// The public workbook's project sheets give the sample size and three tag counts.
// Columns: tests reviewed, Multiple AAA, Missing Assert, Assert Precondition.
// A test can carry more than one deviation tag.
const samples = {
  accumulo: [49, 18, 0, 0],
  archaius: [100, 11, 4, 2],
  cloudstack: [84, 16, 8, 3],
  druid: [225, 46, 1, 7],
  dubbo: [77, 23, 0, 3],
  gson: [100, 10, 3, 0],
  mssql: [100, 6, 10, 0]
};
samples.all = Object.values(samples).reduce((total, row) => total.map((n, i) => n + row[i]), [0, 0, 0, 0]);

const project = document.querySelector('#project');
const bars = document.querySelectorAll('[data-jump]');
function renderSample() {
  const [size, ...counts] = samples[project.value];
  const sum = counts.reduce((n, count) => n + count, 0);
  document.querySelector('#scope').textContent = sum + ' tags · ' + size + ' tests reviewed';
  bars.forEach((bar, i) => {
    bar.querySelector('b').textContent = counts[i];
    bar.querySelector('i').style.setProperty('--value', (sum ? counts[i] * 100 / sum : 0) + '%');
    bar.setAttribute('aria-label', bar.querySelector('span').textContent + ', ' + counts[i] + ' tags. View example');
  });
}
project.addEventListener('change', renderSample);
project.closest('label').hidden = false;
renderSample();
document.querySelector('#tip').hidden = false;
bars.forEach(bar => {
  bar.href = exampleURL(bar.dataset.jump);
  bar.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    showExample(bar.dataset.jump);
    if (location.href !== bar.href) history.pushState(null, '', bar.href);
    const example = document.querySelector('#example');
    const target = example.offsetHeight > window.innerHeight && window.innerWidth <= 905 ? choices : example;
    target.scrollIntoView({block: 'start'});
    choices.querySelector('[aria-pressed=true]').focus({preventScroll: true});
  });
});

document.querySelectorAll('.paper-links button').forEach(button => {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.hidden = false;
  const feedback = panel.querySelector('[role=status]');
  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
    feedback.textContent = '';
  });
  panel.querySelector('.copy').addEventListener('click', async () => {
    const entry = panel.querySelector('code');
    try {
      await navigator.clipboard.writeText(entry.textContent);
      feedback.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(entry);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Text selected. Use your device’s Copy command.';
    }
  });
});
