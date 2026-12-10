const sampleCount = 40;
const svgNamespace = 'http://www.w3.org/2000/svg';

// These bounds describe the infinite tail. They never use the plotted points.
const sequences = {
  reciprocal: {
    label: '1/n',
    value: n => 1 / n,
    domain: [-0.08, 1.12],
    ticks: [0, 0.5, 1],
    envelope(n) {
      return {
        lower: { value: 0, label: '0', attained: false },
        upper: { value: 1 / n, label: unitFraction(n), attained: true, denominator: n, index: n },
        reason: 'The terms decrease to 0. The first term of the tail is its largest.'
      };
    }
  },
  alternatingReciprocal: {
    label: '(−1)ⁿ/n',
    value: n => (n % 2 === 0 ? 1 : -1) / n,
    domain: [-1.1, 1.1],
    ticks: [-1, -0.5, 0, 0.5, 1],
    envelope(n) {
      const even = n % 2 === 0 ? n : n + 1;
      const odd = n % 2 === 1 ? n : n + 1;
      return {
        lower: { value: -1 / odd, label: unitFraction(odd, '−'), attained: true, denominator: odd },
        upper: { value: 1 / even, label: unitFraction(even), attained: true, denominator: even, index: even },
        reason: 'The first odd index (' + odd + ') gives the minimum. The first even index (' + even + ') gives the maximum.'
      };
    }
  },
  threePhase: {
    label: 'x₃ₖ₊₁ = 1/(3k+1), x₃ₖ₊₂ = −1/(3k+2), x₃ₖ = 0',
    value: n => n % 3 === 1 ? 1 / n : n % 3 === 2 ? -1 / n : 0,
    domain: [-0.6, 1.1],
    ticks: [-0.5, 0, 0.5, 1],
    envelope(n) {
      const positive = n + (1 - n % 3 + 3) % 3;
      const negative = n + (2 - n % 3 + 3) % 3;
      return {
        lower: { value: -1 / negative, label: unitFraction(negative, '−'), attained: true, denominator: negative },
        upper: { value: 1 / positive, label: unitFraction(positive), attained: true, denominator: positive, index: positive },
        reason: 'The first index congruent to 1 modulo 3 (' + positive + ') gives the maximum; the first congruent to 2 (' + negative + ') gives the minimum. Every third term is 0.'
      };
    }
  },
  alternating: {
    label: '(−1)ⁿ',
    value: n => n % 2 === 0 ? 1 : -1,
    domain: [-1.1, 1.1],
    ticks: [-1, -0.5, 0, 0.5, 1],
    envelope(n) {
      return {
        lower: { value: -1, label: '−1', attained: true, denominator: 1 },
        upper: { value: 1, label: '1', attained: true, denominator: 1, index: n % 2 === 0 ? n : n + 1 },
        reason: 'Every tail contains both −1 and 1. Those are its only values.'
      };
    }
  }
};

function unitFraction(n, sign = '') {
  return sign + (n === 1 ? '1' : '1/' + n);
}

// Compare the entered decimal with |bound| = 1/denominator without rounding.
function compareEpsilonToBound(decimal, bound) {
  if (bound.value === 0) return 1;
  const [mantissa, exponent = '0'] = decimal.toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const power = Number(exponent) - fraction.length;
  const product = BigInt(whole + fraction) * BigInt(bound.denominator);
  const left = product * 10n ** BigInt(Math.max(0, power));
  const right = 10n ** BigInt(Math.max(0, -power));
  return left === right ? 0 : left > right ? 1 : -1;
}

function scale([min, max], [left, right]) {
  return value => left + (value - min) / (max - min) * (right - left);
}

function svgElement(parent, tag, attributes, content = '') {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (content) element.textContent = content;
  parent.append(element);
  return element;
}

function drawSequence(svg, width, sequence, sample, cutoff, epsilon, markedSupremum) {
  const left = 39;
  const right = width - 25;
  const top = 22;
  const bottom = 173;
  const x = scale([0.3, sampleCount + 0.7], [left, right]);
  const y = scale(sequence.domain, [bottom, top + 3]);
  const cutoffX = x(cutoff);
  const pointSpacing = x(2) - x(1);
  svg.setAttribute('viewBox', '0 0 ' + width + ' 202');
  svg.setAttribute('aria-label', sequence.label + ' for n = 1 to ' + sampleCount +
    '. Points with n at least ' + cutoff + ' are highlighted.');
  svg.replaceChildren();

  svgElement(svg, 'rect', { x: cutoffX, y: top, width: right - cutoffX, height: bottom - top, class: 'te-tail-area' });
  if (epsilon !== null) {
    const high = y(Math.min(epsilon, sequence.domain[1]));
    const low = y(Math.max(-epsilon, sequence.domain[0]));
    svgElement(svg, 'rect', { x: left, y: high, width: right - left, height: low - high, class: 'te-epsilon-band' });
  }
  for (const tick of sequence.ticks) {
    const pos = y(tick);
    svgElement(svg, 'line', { x1: left, x2: right, y1: pos, y2: pos, class: tick === 0 ? 'te-axis' : 'te-grid' });
    svgElement(svg, 'text', { x: left - 7, y: pos + 4, 'text-anchor': 'end' }, String(tick).replace('-', '−'));
  }
  svgElement(svg, 'line', { x1: left, x2: left, y1: top, y2: bottom, class: 'te-axis' });
  svgElement(svg, 'line', { x1: left, x2: right, y1: bottom, y2: bottom, class: 'te-axis' });
  if (epsilon !== null) {
    for (const edge of [-epsilon, epsilon]) {
      if (edge >= sequence.domain[0] && edge <= sequence.domain[1]) {
        svgElement(svg, 'line', { x1: left, x2: right, y1: y(edge), y2: y(edge), class: 'te-epsilon-edge' });
      }
    }
  }
  svgElement(svg, 'line', { x1: cutoffX, x2: cutoffX, y1: top, y2: bottom, class: 'te-cutoff' });
  for (const tick of [1, 10, 20, 30, sampleCount]) {
    svgElement(svg, 'line', { x1: x(tick), x2: x(tick), y1: bottom, y2: bottom + 4, class: 'te-axis' });
    svgElement(svg, 'text', { x: x(tick), y: bottom + 18, 'text-anchor': 'middle' }, String(tick));
  }
  svgElement(svg, 'text', { x: left - 5, y: 13, 'text-anchor': 'end', class: 'te-axis-name' }, 'xₙ');
  svgElement(svg, 'text', { x: right + 12, y: bottom + 18, class: 'te-axis-name' }, 'n');
  svgElement(svg, 'text', {
    x: Math.max(left + 18, Math.min(right - 18, cutoffX)), y: 13,
    'text-anchor': 'middle', class: 'te-cutoff-label'
  }, 'N = ' + cutoff);

  for (const { n, value } of sample) {
    const retained = n >= cutoff;
    const pointClass = retained ? 'te-retained' : 'te-removed';
    svgElement(svg, 'circle', {
      cx: x(n), cy: y(value), r: retained ? Math.min(3.8, pointSpacing * 0.36) : Math.min(3.1, pointSpacing * 0.3),
      class: retained && value === markedSupremum ? pointClass + ' te-supremum' : pointClass,
      'data-index': n
    });
  }
}

function drawTail(svg, width, sequence, tailSample, { lower, upper }, epsilon, markedSupremum) {
  const x = scale(sequence.domain, [25, width - 25]);
  const axisY = 54;
  const intervalY = 25;
  const endpointRadius = Math.min(4.8, (x(upper.value) - x(lower.value)) / 3);
  svg.setAttribute('viewBox', '0 0 ' + width + ' 98');
  svg.setAttribute('aria-label', tailSample.length + ' distinct sampled tail values. ' +
    'The infinite tail has infimum ' + lower.label + ' and supremum ' + upper.label + '.');
  svg.replaceChildren();

  if (epsilon !== null) {
    const left = x(Math.max(-epsilon, sequence.domain[0]));
    const right = x(Math.min(epsilon, sequence.domain[1]));
    svgElement(svg, 'rect', { x: left, y: 13, width: right - left, height: 51, class: 'te-epsilon-band' });
    for (const edge of [-epsilon, epsilon]) {
      if (edge >= sequence.domain[0] && edge <= sequence.domain[1]) {
        svgElement(svg, 'line', { x1: x(edge), x2: x(edge), y1: 13, y2: 64, class: 'te-epsilon-edge' });
      }
    }
  }

  svgElement(svg, 'line', { x1: 14, x2: width - 15, y1: axisY, y2: axisY, class: 'te-axis' });
  svgElement(svg, 'path', { d: 'M ' + (width - 21) + ' 50 l 6 4 -6 4', class: 'te-axis te-arrow' });
  svgElement(svg, 'line', { x1: x(lower.value), x2: x(upper.value), y1: intervalY, y2: intervalY, class: 'te-envelope-line' });
  for (const tick of sequence.ticks) {
    svgElement(svg, 'line', { x1: x(tick), x2: x(tick), y1: axisY - 4, y2: axisY + 5, class: 'te-axis' });
    svgElement(svg, 'text', { x: x(tick), y: 78, 'text-anchor': 'middle' }, String(tick).replace('-', '−'));
  }
  for (const bound of [lower, upper]) {
    const pos = x(bound.value);
    const pointClass = bound.attained ? 'te-endpoint te-attained' : 'te-endpoint';
    svgElement(svg, 'line', { x1: pos, x2: pos, y1: intervalY, y2: axisY + 7, class: 'te-grid' });
    svgElement(svg, 'circle', {
      cx: pos, cy: intervalY, r: endpointRadius,
      class: bound === upper && bound.value === markedSupremum ? pointClass + ' te-supremum' : pointClass
    });
  }
  for (const value of tailSample) {
    if (value !== markedSupremum) {
      svgElement(svg, 'circle', { cx: x(value), cy: axisY, r: 3.5, class: 'te-sample-point' });
    }
  }
  if (tailSample.includes(markedSupremum)) {
    svgElement(svg, 'circle', { cx: x(markedSupremum), cy: axisY, r: 4.2, class: 'te-sample-point te-supremum' });
  }
}

function mountExplorer(root) {
  const initial = Object.hasOwn(sequences, root.dataset.sequence) ? root.dataset.sequence : 'reciprocal';
  const start = Number(root.dataset.start);
  const cutoff = Number.isInteger(start) && start >= 1 && start <= sampleCount ? start : 7;
  const highlightSupremum = root.dataset.highlightSupremum === 'true';
  root.classList.add('tail-explorer');
  root.innerHTML = `
    <header class="te-heading">
      <span class="te-title" role="heading" aria-level="3">Tail Truncation Explorer</span>
      <p>Move the cutoff to compare a sequence with the values that remain.</p>
    </header>
    <div class="te-controls">
      <label>Sequence<select class="te-select"></select></label>
      <label class="te-range-label">
        <span>Starting index <strong>N = <span class="te-cutoff-value"></span></strong></span>
        <input aria-label="Starting index N" type="range" min="1" max="${sampleCount}" step="1" value="${cutoff}">
      </label>
      <label>ε (around 0)<input class="te-epsilon-input" type="number" min="0" step="any" value="0.2"></label>
    </div>
    <div class="te-plots">
      <section class="te-view" aria-label="Sequence plot">
        <div class="te-view-head">
          <strong>Sequence sample</strong>
          <span class="te-legend">
            <span><i class="te-dot te-legend-muted" aria-hidden="true"></i>n &lt; N</span>
            <span><i class="te-dot" aria-hidden="true"></i>n ≥ N</span>
            ${highlightSupremum ? '<span><i class="te-dot te-legend-supremum" aria-hidden="true"></i>Terms attaining sup</span>' : ''}
            <span><i class="te-band-key" aria-hidden="true"></i>ε-band</span>
          </span>
        </div>
        <svg class="te-sequence-plot" role="img"></svg>
      </section>
      <section class="te-view" aria-label="Tail on the real line">
        <div class="te-view-head">
          <strong>Tail on the real line</strong>
          <span class="te-legend">
            <span><i class="te-dot te-legend-sample" aria-hidden="true"></i>Sampled tail values</span>
            <span><i class="te-segment" aria-hidden="true"></i>Interval envelope</span>
          </span>
        </div>
        <svg class="te-tail-plot" role="img"></svg>
      </section>
    </div>
    <dl class="te-results" aria-live="polite">
      <div><dt>Infimum of T<sub>N</sub></dt><dd class="te-inf"></dd></div>
      <div><dt>Supremum of T<sub>N</sub></dt><dd class="te-sup"></dd></div>
      <div><dt>Interval envelope</dt><dd class="te-interval"></dd></div>
    </dl>
    <p class="te-epsilon-status" role="status"></p>
    <p class="te-reason"></p>
    <p class="te-note">The plots only show indices 1–${sampleCount}. On the real line, coincident sampled values are drawn once.
    The envelope is the smallest interval containing the infinite tail T<sub>N</sub> = {xₙ : n ≥ N}.
    An open endpoint marks a bound the tail does not attain.</p>
  `;

  const select = root.querySelector('select');
  const slider = root.querySelector('input[type="range"]');
  const epsilonInput = root.querySelector('.te-epsilon-input');
  const epsilonStatus = root.querySelector('.te-epsilon-status');
  const cutoffLabel = root.querySelector('.te-cutoff-value');
  const sequencePlot = root.querySelector('.te-sequence-plot');
  const tailPlot = root.querySelector('.te-tail-plot');
  const infimum = root.querySelector('.te-inf');
  const supremum = root.querySelector('.te-sup');
  const interval = root.querySelector('.te-interval');
  const reason = root.querySelector('.te-reason');
  for (const [key, sequence] of Object.entries(sequences)) {
    select.add(new Option('xₙ = ' + sequence.label, key, false, key === initial));
  }

  function update() {
    const n = slider.valueAsNumber;
    const sequence = sequences[select.value];
    const envelope = sequence.envelope(n);
    const { lower, upper } = envelope;
    const markedSupremum = highlightSupremum && upper.attained ? upper.value : null;
    const epsilonValue = epsilonInput.valueAsNumber;
    const epsilon = Number.isFinite(epsilonValue) && epsilonValue > 0 ? epsilonValue : null;
    const sample = Array.from({ length: sampleCount }, (_, i) => ({
      n: i + 1, value: sequence.value(i + 1)
    }));
    const tailSample = [...new Set(sample.slice(n - 1).map(point => point.value))];
    const width = Math.round(sequencePlot.getBoundingClientRect().width);

    cutoffLabel.textContent = n;
    infimum.textContent = lower.label;
    supremum.textContent = upper.label;
    if (markedSupremum !== null) {
      const index = document.createElement('sub');
      index.textContent = upper.index;
      supremum.append(' = x', index);
      supremum.classList.add('te-supremum');
    } else {
      supremum.classList.remove('te-supremum');
    }
    interval.textContent = (lower.attained ? '[' : '(') + lower.label + ', ' +
      upper.label + (upper.attained ? ']' : ')');
    reason.textContent = envelope.reason;
    epsilonInput.setAttribute('aria-invalid', String(epsilon === null));
    if (epsilon === null) {
      epsilonStatus.textContent = 'Enter a positive ε to show the open band (−ε, ε).';
      epsilonStatus.dataset.contained = 'unknown';
    } else {
      const bounds = [lower, upper];
      const comparisons = bounds.map(bound => compareEpsilonToBound(epsilonInput.value, bound));
      const contained = comparisons.every((comparison, i) => comparison > 0 || (comparison === 0 && !bounds[i].attained));
      epsilonStatus.dataset.contained = String(contained);
      epsilonStatus.textContent = contained
        ? 'Every term of the infinite tail is inside the open ε-band.'
        : 'The infinite tail is not contained in the open ε-band.';
      if (!contained && comparisons.some((comparison, i) => comparison === 0 && bounds[i].attained)) {
        epsilonStatus.textContent += ' A tail term lies on the excluded boundary.';
      }
    }
    if (width > 80) {
      drawSequence(sequencePlot, width, sequence, sample, n, epsilon, markedSupremum);
      drawTail(tailPlot, width, sequence, tailSample, envelope, epsilon, markedSupremum);
    }
  }

  select.addEventListener('change', update);
  slider.addEventListener('input', update);
  epsilonInput.addEventListener('input', update);
  new ResizeObserver(update).observe(sequencePlot);
  update();
}

document.querySelectorAll('[data-tail-explorer]').forEach(mountExplorer);
