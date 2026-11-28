import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { NorthstarLogo } from '../../src/components/ui/NorthstarLogo';

describe('NorthstarLogo', () => {
  it('defaults to signature mode with zero pre-shown ring flash and valid CSS selectors', () => {
    const { container } = render(<NorthstarLogo size={64} />);

    const styleEl = container.querySelector('style');
    expect(styleEl).not.toBeNull();
    expect(styleEl!.textContent).toContain('.ns-mask-stroke-u');
    expect(styleEl!.textContent).toContain('stroke-opacity:0');

    const maskPath = container.querySelector('mask path');
    expect(maskPath).not.toBeNull();
    expect(maskPath!.getAttribute('stroke-opacity')).toBe('0');
    expect(maskPath!.getAttribute('stroke-dashoffset')).toBe('470');
  });
});
