const segment = document.querySelector('#linear-interpolation-explorer');
const origin = document.querySelector('#origin-change-explorer');
const a = [1, 1];
const b = [5, 3];
const decimal = value => (Math.abs(value) < 0.005 ? 0 : value).toFixed(2);
const pair = ([x, y]) => '(' + decimal(x) + ', ' + decimal(y) + ')';

if (segment) {
  segment.innerHTML = `
    <div class="li-title" role="heading" aria-level="4">Exploring a Line Segment</div>
    <div class="li-controls">
      <label>Parameter t
        <input type="range" min="-1" max="2" step="0.01" value="0.5">
      </label>
    </div>
    <svg viewBox="0 0 520 178" role="img" aria-label="The highlighted segment from a to b and its extensions">
      <path class="li-extension" d="M70 183L450 31"></path>
      <line class="li-segment" x1="204" y1="129.4" x2="316" y2="84.6"></line>
      <circle class="li-endpoint" cx="204" cy="129.4" r="4"></circle>
      <circle class="li-endpoint" cx="316" cy="84.6" r="4"></circle>
      <text x="191" y="117">a</text>
      <text x="319" y="108">b</text>
      <circle class="li-marker" r="7" data-probe></circle>
    </svg>
    <output class="li-result" aria-live="polite"></output>
  `;
  const slider = segment.querySelector('input');
  const probe = segment.querySelector('[data-probe]');
  const result = segment.querySelector('output');

  function updateSegment() {
    const t = Number(slider.value);
    const x = a.map((coordinate, i) => coordinate + t * (b[i] - coordinate));
    const beyond = t < 0 || t > 1;
    let position = 'Segment interior';
    if (t === 0 || t === 1) position = t === 0 ? 'Endpoint a' : 'Endpoint b';
    if (beyond) position = t < 0 ? 'Extension beyond a' : 'Extension beyond b';
    probe.setAttribute('cx', 204 + 112 * t);
    probe.setAttribute('cy', 129.4 - 44.8 * t);
    probe.classList.toggle('li-outside-point', beyond);
    result.textContent = 't = ' + t.toFixed(2) +
      ' · x = a + t(b − a) = (1 − t)a + tb = ' + pair(x) + ' · ' + position;
  }

  slider.addEventListener('input', updateSegment);
  updateSegment();
}

if (origin) {
  origin.innerHTML = `
    <div class="li-title" role="heading" aria-level="4">Changing the Origin</div>
    <div class="li-controls">
      <label>Coefficient α <input type="range" min="-0.5" max="1.5" step="0.05" value="0.4"></label>
      <label>Coefficient β <input type="range" min="-0.5" max="1.5" step="0.05" value="0.25"></label>
      <label>Origin shift c₁ <input type="range" min="-2" max="2" step="0.25" value="2"></label>
      <label>Origin shift c₂ <input type="range" min="-2" max="2" step="0.25" value="1"></label>
      <button type="button" class="li-normalise">Set α + β = 1</button>
    </div>
    <svg viewBox="0 0 520 365" role="img" aria-label="Fixed points a and b, old and shifted origin axes, and the two results of the combination rule">
      <path class="li-axis" d="M20 225H508 M180 20V345"></path>
      <path class="li-shifted-axis" data-shifted-axes></path>
      <line class="li-outside-segment" data-difference></line>
      <circle class="li-endpoint" cx="202" cy="205" r="4"></circle>
      <circle class="li-endpoint" cx="290" cy="165" r="4"></circle>
      <text x="208" y="222">a</text>
      <text x="296" y="160">b</text>
      <text x="163" y="244">O</text>
      <text data-new-origin>O′</text>
      <circle class="li-marker" r="6" data-old-point></circle>
      <circle class="li-recomputed-point" r="10" data-new-point></circle>
    </svg>
    <div class="li-result" aria-live="polite">
      <div data-coefficients></div>
      <div data-coordinates></div>
      <div data-same-point></div>
      <div><span class="li-legend-old">●</span> <span data-old-result></span></div>
      <div><span class="li-legend-new">○</span> <span data-new-result></span></div>
      <div data-delta></div>
    </div>
  `;

  const [alphaInput, betaInput, dxInput, dyInput] = origin.querySelectorAll('input');
  const axes = origin.querySelector('[data-shifted-axes]');
  const originLabel = origin.querySelector('[data-new-origin]');
  const difference = origin.querySelector('[data-difference]');
  const original = origin.querySelector('[data-old-point]');
  const recomputed = origin.querySelector('[data-new-point]');
  const coefficients = origin.querySelector('[data-coefficients]');
  const coordinates = origin.querySelector('[data-coordinates]');
  const samePoint = origin.querySelector('[data-same-point]');
  const oldResult = origin.querySelector('[data-old-result]');
  const newResult = origin.querySelector('[data-new-result]');
  const delta = origin.querySelector('[data-delta]');
  const toPlot = ([x, y]) => [180 + 22 * x, 225 - 20 * y];

  function updateOrigin() {
    const alpha = Number(alphaInput.value);
    const beta = Number(betaInput.value);
    const c = [Number(dxInput.value), Number(dyInput.value)];
    const newCoordinates = point => point.map((value, i) => value - c[i]);
    const aPrime = newCoordinates(a);
    const bPrime = newCoordinates(b);
    const x = a.map((value, i) => alpha * value + beta * b[i]);
    const recomputedInNewFrame = aPrime.map((value, i) => alpha * value + beta * bPrime[i]);
    const xTilde = recomputedInNewFrame.map((value, i) => value + c[i]);
    const displacement = c.map(value => (1 - alpha - beta) * value);
    const [ox, oy] = toPlot(c);
    const [px, py] = toPlot(x);
    const [qx, qy] = toPlot(xTilde);

    axes.setAttribute('d', 'M20 ' + oy + ' H508 M' + ox + ' 20 V345');
    originLabel.setAttribute('x', ox + 6);
    originLabel.setAttribute('y', oy + 17);
    original.setAttribute('cx', px);
    original.setAttribute('cy', py);
    recomputed.setAttribute('cx', qx);
    recomputed.setAttribute('cy', qy);
    difference.setAttribute('x1', px);
    difference.setAttribute('y1', py);
    difference.setAttribute('x2', qx);
    difference.setAttribute('y2', qy);

    coefficients.textContent = 'α = ' + alpha.toFixed(2) + ' · β = ' + beta.toFixed(2) +
      ' · α + β = ' + (alpha + beta).toFixed(2) + ' · c = ' + pair(c);
    coordinates.textContent = 'Fixed points in the new frame  a′ = ' + pair(aPrime) + ', b′ = ' + pair(bPrime);
    samePoint.textContent = 'The same point x in the new frame  x − c = ' + pair(newCoordinates(x));
    oldResult.textContent = 'Original result (old coordinates)  x = αa + βb = ' + pair(x);
    newResult.textContent = 'Recomputed result (old coordinates)  x̃ = c + α(a − c) + β(b − c) = ' + pair(xTilde);
    delta.textContent = 'x̃ − x = (1 − α − β)c = ' + pair(displacement);
  }

  origin.addEventListener('input', updateOrigin);
  origin.querySelector('button').addEventListener('click', () => {
    betaInput.value = (1 - Number(alphaInput.value)).toFixed(2);
    updateOrigin();
  });
  updateOrigin();
}
