import React, { useState } from 'react';

const MagneticButton = ({ children, className = '', onClick, type = 'button', href, style = {} }) => {
  const [isHovered, setIsHovered] = useState(false);

  const Component = href ? 'a' : 'button';
  const props = href ? { href, onClick } : { type, onClick };

  return (
    <Component
      className={`magnetic-button ${className} ${isHovered ? 'hovered' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        cursor: 'pointer',
        transition: 'box-shadow 0.3s ease, border-color 0.3s ease, background 0.3s ease, color 0.3s ease',
        ...style,
      }}
      {...props}
    >
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
    </Component>
  );
};

export default MagneticButton;
