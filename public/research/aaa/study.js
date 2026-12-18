// Each snippet illustrates the structure with the same fictional shopping cart.
// Counts are tags from the 2025 workbook across all seven open-source projects.
const setup = ['arrange', '  Cart cart = new Cart();'];
const add = ['act', '  cart.add("book");'];
const check = ['assert', '  assertEquals(1, cart.size());'];
const examples = {
  multiple: {
    method: 'addItems',
    count: 130,
    steps: [setup, add, check, ['arrange', '  cart = new Cart();'], ['act', '  cart.add("pen");'], check],
    explanation: 'The test starts over with a second cart. Give each scenario its own test, or parameterize the item so each run has one setup, one action and one check.'
  },
  early: {
    method: 'addBook',
    count: 15,
    steps: [setup, ['assert', '  assertTrue(cart.isEmpty());'], add, check],
    explanation: 'The first assertion tests the constructor before the cart receives a book. Check the initial state in its own test so this one focuses on adding an item.'
  },
  missing: {
    method: 'addBook',
    count: 26,
    steps: [setup, add],
    explanation: 'This test tells us how to add a book but leaves the expected outcome unstated. Check that the cart contains exactly one item after the addition.'
  },
  quit: {
    method: 'addBook',
    count: 3,
    steps: [
      ['arrange', '  Cart cart = loadFixture();'],
      ['arrange', '  if (cart == null) return;'],
      add, check
    ],
    explanation: 'The test returns silently when the fixture is missing. Use a test assumption to mark a genuine skip. If the fixture is required, report the setup failure.'
  },
  acts: {
    method: 'addAndRemove',
    count: 2,
    steps: [setup, add, ['act', '  cart.remove("book");'], ['assert', '  assertTrue(cart.isEmpty());']],
    explanation: 'Adding and removing share a single check. To test removal on its own, start with a cart that already contains a book. Test addition separately.'
  },
  suppressed: {
    method: 'addBook',
    count: 4,
    steps: [
      setup,
      ['act', '  try {'],
      ['act', '    cart.add("book");'],
      ['act', '  } catch (CartException e) {'],
      ['act', '    e.printStackTrace();'],
      ['act', '  }'],
      check
    ],
    explanation: 'The catch block logs an unexpected exception and continues to the size check. Let the exception reach the test runner so the report identifies the action that stopped.'
  },
  obscure: {
    method: 'addBook',
    count: 8,
    steps: [
      setup, add,
      ['assert', '  boolean valid = false;'],
      ['assert', '  if (cart.size() == 1) {'],
      ['assert', '    valid = true;'],
      ['assert', '  }'],
      ['assert', '  assertTrue(valid);']
    ],
    explanation: 'A branch and a flag hide the expected size. Replace them with assertEquals(1, cart.size()) so readers can see the expected and actual values together.'
  },
  classic: {
    method: 'addBook',
    steps: [setup, add, check],
    explanation: 'One test describes one scenario. Start with an empty cart, add one book, then check that the cart contains exactly one item.'
  }
};

const choices = document.querySelector('#example .choices');
const code = document.querySelector('#code');
const buttons = [...choices.querySelectorAll('button[data-case]')];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function showExample(key) {
  const { method, count, steps, explanation } = examples[key];
  const lines = [['', '@Test'], ['', 'void ' + method + '() {'], ...steps, ['', '}']];
  const current = buttons.find(button => button.dataset.case === key);
  for (const button of buttons) {
    button.setAttribute('aria-pressed', String(button === current));
  }
  const phase = current.querySelector('small')?.textContent;
  const group = phase ? phase + ' block' : 'AAA deviation';
  document.querySelector('#case-meta').textContent = count
    ? group + ' · ' + count + ' tags in 735 tests'
    : 'Reference · One scenario';
  document.querySelector('#case-title').textContent = current.firstChild.textContent.trim();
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
  url.searchParams.set('case', key);
  url.hash = 'example';
  return url;
}

function restoreExample() {
  const key = new URLSearchParams(location.search).get('case');
  showExample(Object.hasOwn(examples, key) ? key : 'multiple');
}

function choose(button) {
  showExample(button.dataset.case);
  history.replaceState(history.state, '', exampleURL(button.dataset.case));
  // On a phone the editor is below the controls. Reveal its title and first lines.
  if (window.innerWidth <= 905 && code.getBoundingClientRect().top > innerHeight - 120) {
    choices.scrollIntoView({ block: 'start' });
  }
}

buttons.forEach((button, index) => {
  button.addEventListener('click', () => choose(button));
  button.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    let next;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown': next = (index + 1) % buttons.length; break;
      case 'ArrowLeft':
      case 'ArrowUp': next = (index + buttons.length - 1) % buttons.length; break;
      case 'Home': next = 0; break;
      case 'End': next = buttons.length - 1; break;
      default: return;
    }
    event.preventDefault();
    buttons[next].focus();
    choose(buttons[next]);
  });
});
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
