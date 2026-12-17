import { describe, expect, it } from '@jest/globals';
import camperAdminAttributes from '../camperAdminAttributes.ts';

// #61: the Lark Camp admin tool (larktraditionalarts/lark-camp-admin-tool#107)
// writes each camper's crew position to this field through Camphoric's API.
// The key `position` is the contract with that tool: don't rename it.
describe('Position', () => {
  it('is an optional text field keyed `position`', () => {
    const field = camperAdminAttributes.position;
    expect(field.data).toEqual({ type: 'string', title: 'Position' });
    expect(field.data).not.toHaveProperty('default');
  });

  it('tells the registrar the admin tool overwrites it', () => {
    expect(camperAdminAttributes.position.ui['ui:help']).toMatch(/Lark Camp admin tool/);
  });
});
