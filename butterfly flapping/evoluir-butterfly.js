/* Evoluir butterfly — hover flap + loading-screen helper. No dependencies. */
(function(){
  // Hover: any element with [data-evo-flap] flaps the .evo-bf inside it (or itself).
  // The flap always finishes its stroke before stopping, so it never snaps.
  function bind(trigger){
    var bf = trigger.classList.contains('evo-bf') ? trigger : trigger.querySelector('.evo-bf');
    if(!bf || trigger.__evo) return; trigger.__evo = true;
    var hovering = false;
    var start = function(){ hovering = true; bf.classList.add('is-flapping'); };
    var stop  = function(){ hovering = false; };
    trigger.addEventListener('pointerenter', start);
    trigger.addEventListener('pointerleave', stop);
    trigger.addEventListener('focusin', start);
    trigger.addEventListener('focusout', stop);
    bf.addEventListener('animationiteration', function(e){
      if(!hovering && /evo-flap-l/.test(e.animationName)) bf.classList.remove('is-flapping');
    });
  }
  function init(root){ (root||document).querySelectorAll('[data-evo-flap]').forEach(bind); }

  // Loading screen: hides .evo-loader once the page has loaded,
  // but keeps it up for at least one full flap so it never flickers.
  function loader(minMs){
    var el = document.querySelector('.evo-loader'); if(!el) return;
    var t0 = performance.now(); minMs = minMs || 1400;
    function done(){ setTimeout(function(){ el.classList.add('is-done'); },
      Math.max(0, minMs - (performance.now() - t0))); }
    if(document.readyState === 'complete') done(); else window.addEventListener('load', done);
  }

  window.EvoButterfly = { init:init, loader:loader };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ init(); });
  else init();
})();
