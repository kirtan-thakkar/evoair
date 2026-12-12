import React, { useEffect, useRef, useState } from 'react';

const BUTTERFLY_PATH_D =
  'M256.009 217.629C251.809 219.158 249.898 228.131 248.188 232.718C242.807 250.213 237.074 267.633 230.535 284.753C223.318 304.128 214.668 322.901 203.05 339.895C191.055 358.343 179.387 373.407 158.943 353.38C136.11 331.749 109.53 309.066 102.691 277.033C94.9705 240.964 133.068 213.644 133.42 180.032C132.816 163.74 122.154 149.378 111.894 137.296C84.5347 106.993 52.0705 81.7025 23.655 52.2012C15.9853 44.1804 8.51676 35.6835 3.61318 25.6826C-11.4496 -8.85673 24.1579 0.7431 44.7026 5.32996C116.747 20.6947 182.128 60.9237 236.068 110.076C241.474 115.214 248.565 122.082 256.009 122.082C261.994 122.333 268.18 117.671 272.807 113.359C286.185 100.451 300.468 88.3948 315.556 77.4665C364.717 41.8244 420.191 13.3256 480.24 1.92115C505.337 -3.86883 522.663 2.79841 507.072 30.5702C502.269 38.7163 495.781 45.6091 489.167 52.3015C464.75 76.7647 437.894 99.3983 413.326 124.037C394.566 143.863 369.344 169.329 382.697 198.73C391.951 222.191 411.314 243.22 410.811 269.639C408.623 301.546 382.043 326.711 360.166 348.041C334.743 373.557 324.91 364.108 308.188 337.188C295.841 318.565 286.185 298.313 279.068 277.233C273.838 262.545 269.135 247.506 264.559 232.518C262.773 228.056 260.963 218.281 256.21 217.579H256.034L256.009 217.629ZM227.794 265.152C233.276 263.623 235.338 246.228 238.13 236.979C244.24 208.907 260.032 162.511 248.063 135.968C226.864 98.6714 144.157 53.8555 104.074 36.1848C93.688 31.4976 1.07338 -4.69597 22.3976 28.941C26.7228 35.107 33.6884 41.0724 39.6985 46.0854C102.188 97.8944 166.663 151.834 208.432 222.893C213.637 232.643 217.635 243.02 221.105 253.547C222.338 257.357 225.431 265.302 227.669 265.127H227.82L227.794 265.152ZM284.575 263.097C287.065 263.999 290.46 256.028 291.792 252.143C295.59 241.265 299.94 230.437 305.598 220.236C316.21 200.61 330.091 183.04 344.902 166.422C369.47 138.9 394.918 112.106 422.982 88.2193C436.888 76.2384 451.121 64.6835 465.329 53.0785C473.803 45.9601 483.535 38.7414 489.947 29.9436C497.416 19.6921 492.059 13.9773 480.743 14.9799C419.16 22.9004 298.582 83.457 265.112 136.093C253.117 164.216 267.224 204.395 273.511 233.244C275.799 241.942 278.968 256.881 282.362 261.417C282.916 262.244 283.62 262.846 284.45 263.097H284.6H284.575ZM355.463 169.881C350.836 167.951 344.424 176.347 341.029 180.007C317.869 208.305 296.168 242.669 293.352 280.341C293.251 296.583 300.946 312.349 307.584 327.137C313.494 337.84 319.604 356.313 332.404 359.195C339.521 360.073 345.857 353.455 350.434 348.317C364.717 331.674 378.699 314.906 389.059 295.531C416.067 243.045 381.54 234.122 363.259 193.341C359.411 183.867 360.065 173.665 355.639 169.981L355.463 169.881ZM157.007 169.104C152.204 172.738 153.034 186.373 148.608 195.447C143.629 207.954 134.174 218.331 126.152 229.159C107.619 251.868 110.637 275.429 125.524 299.541C132.841 311.773 141.441 323.227 150.243 334.406C158.365 343.154 167.267 359.697 180.318 359.095C192.941 356.012 197.795 338.291 203.805 327.814C210.443 313.652 218.591 298.964 219.018 283.249C217.51 244.749 195.154 209.859 172.095 180.533C168.549 176.573 162.187 167.575 157.183 169.003L157.007 169.104Z';

/** Injects the shared #evo-bf-shape SVG sprite once into document.body across all entry points. */
function ensureButterflySprite() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('evo-bf-shape')) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const defs = document.createElementNS(svgNS, 'defs');

  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('id', 'evo-bf-shape');
  path.setAttribute('transform', 'translate(0 40)');
  path.setAttribute('fill', 'currentColor');
  path.setAttribute('d', BUTTERFLY_PATH_D);

  const clipL = document.createElementNS(svgNS, 'clipPath');
  clipL.setAttribute('id', 'evo-bf-clip-l');
  clipL.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const rectL = document.createElementNS(svgNS, 'rect');
  rectL.setAttribute('x', '-40');
  rectL.setAttribute('y', '-40');
  rectL.setAttribute('width', '296.9');
  rectL.setAttribute('height', '500');
  clipL.appendChild(rectL);

  const clipR = document.createElementNS(svgNS, 'clipPath');
  clipR.setAttribute('id', 'evo-bf-clip-r');
  clipR.setAttribute('clipPathUnits', 'userSpaceOnUse');
  const rectR = document.createElementNS(svgNS, 'rect');
  rectR.setAttribute('x', '256.1');
  rectR.setAttribute('y', '-40');
  rectR.setAttribute('width', '300');
  rectR.setAttribute('height', '500');
  clipR.appendChild(rectR);

  defs.appendChild(path);
  defs.appendChild(clipL);
  defs.appendChild(clipR);
  svg.appendChild(defs);

  document.body.insertBefore(svg, document.body.firstChild);
}

/**
 * Reusable Evoluir butterfly SVG logo powered by the #evo-bf-shape sprite.
 * Supports continuous loading loop (`loop`) or smooth stroke-completing hover flap (`flapOnHover`).
 */
export const ButterflyLogo = ({
  loop = false,
  flapOnHover = false,
  flapping: controlledFlapping,
  onAnimationIteration,
  className = '',
  style,
}) => {
  const [internalFlapping, setInternalFlapping] = useState(false);
  const hoveringRef = useRef(false);

  useEffect(() => {
    ensureButterflySprite();
  }, []);

  const isControlled = controlledFlapping !== undefined;
  const isFlapping = isControlled ? controlledFlapping : internalFlapping;

  const handleStart = () => {
    if (!flapOnHover || isControlled) return;
    hoveringRef.current = true;
    setInternalFlapping(true);
  };

  const handleStop = () => {
    if (!flapOnHover || isControlled) return;
    hoveringRef.current = false;
  };

  const handleAnimIteration = (e) => {
    if (onAnimationIteration) onAnimationIteration(e);
    if (!flapOnHover || isControlled) return;
    if (!hoveringRef.current && /evo-flap-l/.test(e.animationName)) {
      setInternalFlapping(false);
    }
  };

  const classes = [
    'evo-bf',
    loop ? 'evo-bf--loop' : '',
    isFlapping ? 'is-flapping' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={classes}
      style={style}
      onPointerEnter={flapOnHover ? handleStart : undefined}
      onPointerLeave={flapOnHover ? handleStop : undefined}
      onFocus={flapOnHover ? handleStart : undefined}
      onBlur={flapOnHover ? handleStop : undefined}
      onAnimationIteration={handleAnimIteration}
    >
      <svg viewBox="0 0 513 420" aria-hidden="true" focusable="false">
        <g className="evo-bf__body">
          <g className="evo-bf__wing evo-bf__wing--l">
            <use href="#evo-bf-shape" clipPath="url(#evo-bf-clip-l)" />
          </g>
          <g className="evo-bf__wing evo-bf__wing--r">
            <use href="#evo-bf-shape" clipPath="url(#evo-bf-clip-r)" />
          </g>
        </g>
      </svg>
    </span>
  );
};

/**
 * Navigation butterfly logo link that smoothly completes its wing stroke on hover-out.
 */
export const NavLogo = ({
  href = '#home',
  className = '',
  ariaLabel = 'Evoluir Home',
  onClick,
  style,
}) => {
  const [flapping, setFlapping] = useState(false);
  const hoveringRef = useRef(false);

  const handleStart = () => {
    hoveringRef.current = true;
    setFlapping(true);
  };

  const handleStop = () => {
    hoveringRef.current = false;
  };

  const handleAnimationIteration = (e) => {
    if (!hoveringRef.current && /evo-flap-l/.test(e.animationName)) {
      setFlapping(false);
    }
  };

  return (
    <a
      href={href}
      className={`nav-logo ${className}`.trim()}
      aria-label={ariaLabel}
      onClick={onClick}
      style={style}
      onPointerEnter={handleStart}
      onPointerLeave={handleStop}
      onFocus={handleStart}
      onBlur={handleStop}
    >
      <ButterflyLogo
        flapping={flapping}
        onAnimationIteration={handleAnimationIteration}
      />
    </a>
  );
};

export default ButterflyLogo;
