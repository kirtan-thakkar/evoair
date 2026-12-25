import React from 'react';

const ShadeFormulaSelector = ({
  formulas,
  selectedFormulaId,
  selectedShade,
  onSelectFormula,
  onSelectShade,
  formulaLabel = 'Formula',
  shadeLabel = 'Shade',
}) => {
  const selectedFormula = formulas.find((f) => f.id === selectedFormulaId) || formulas[0];

  return (
    <>
      <div className="ed-selector-group">
        <div className="ed-section-label">{formulaLabel}</div>
        <div className="ed-formula-row" role="radiogroup" aria-label={`Choose ${typeof formulaLabel === 'string' ? formulaLabel : 'formula'}`}>
          {formulas.map((formula) => {
            const isSelected = selectedFormulaId === formula.id;
            return (
              <button
                key={formula.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`ed-formula-btn${isSelected ? ' is-selected' : ''}`}
                onClick={() => onSelectFormula(formula.id)}
              >
                {formula.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="ed-selector-group">
        <div className="ed-section-label ed-shade-readout">
          <span>{shadeLabel}</span>
          <span className="ed-shade-dash">—</span>
          <span className="ed-shade-active-name">
            {selectedShade.code} {selectedShade.name}
          </span>
        </div>
        <div className="ed-swatch-row" role="radiogroup" aria-label={`Choose ${shadeLabel}`}>
          {selectedFormula.shades.map((shade) => {
            const isSelected = selectedShade.code === shade.code;
            return (
              <button
                key={shade.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`${shade.code} ${shade.name}`}
                className={`ed-swatch-btn${isSelected ? ' is-selected' : ''}`}
                style={{ '--swatch': shade.color }}
                onClick={() => onSelectShade(selectedFormulaId, shade)}
              >
                <span className="ed-swatch-tooltip" aria-hidden="true">
                  {shade.code} {shade.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default ShadeFormulaSelector;
