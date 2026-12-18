import { describe, expect, it } from '@jest/globals';

import camperSchema, { carpoolOptions } from '../camperSchema.ts';
import registrationSchema from '../registrationSchema.ts';
import registrationUISchema from '../registrationUISchema.ts';

const { definitions } = registrationSchema;
const camperOrder = registrationUISchema.campers.items['ui:order'];

// Every key, at any depth, of a schema
function keysOf(node: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(node)) node.forEach(item => keysOf(item, keys));
  else if (node && typeof node === 'object') {
    Object.entries(node).forEach(([key, value]) => {
      keys.add(key);
      keysOf(value, keys);
    });
  }
  return keys;
}

// Every $ref, at any depth, of a schema
function refsOf(node: unknown, refs: string[] = []): string[] {
  if (Array.isArray(node)) node.forEach(item => refsOf(item, refs));
  else if (node && typeof node === 'object') {
    Object.entries(node).forEach(([key, value]) => {
      if (key === '$ref') refs.push(value as string);
      else refsOf(value, refs);
    });
  }
  return refs;
}

describe('the short address', () => {
  // The names Camphoric's ShortAddress field takes
  it('is only a ZIP code and a city, ZIP first, both required', () => {
    const shortAddress = definitions.short_address;
    expect(Object.keys(shortAddress.properties)).toEqual(['zip_code', 'city']);
    expect(shortAddress.required).toEqual(['zip_code', 'city']);
  });

  it('keeps the old address\'s titles and limits', () => {
    const { city, zip_code } = definitions.short_address.properties;
    expect(city).toEqual({ type: 'string', maxLength: 50, title: 'City' });
    expect(zip_code).toEqual({ type: 'string', minLength: 3, maxLength: 10, title: 'ZIP code or Postal Code' });
  });
});

describe('a camper\'s address', () => {
  it('is a short address, always asked and required', () => {
    expect(camperSchema.properties.camper_address).toEqual({ title: 'Address', $ref: '#/definitions/short_address' });
    expect(camperSchema.required).toContain('camper_address');
    expect(camperSchema.dependencies).not.toHaveProperty('address_different_than_payer');
    expect(camperSchema.properties).not.toHaveProperty('address_different_than_payer');
  });

  it('uses Camphoric\'s ShortAddress field', () => {
    expect(registrationUISchema.campers.items.camper_address).toEqual({ 'ui:field': 'ShortAddress' });
  });
});

describe('no other address', () => {
  it('is on the form: no billing address, and no full address definition', () => {
    expect(registrationSchema.properties.payment.properties).not.toHaveProperty('payer_billing_address');
    expect(Object.keys(definitions)).not.toContain('address');
    const everyKey = new Set([...keysOf(registrationSchema), ...keysOf(camperSchema)]);
    for (const field of ['street_address', 'state_or_province', 'country', 'payer_billing_address']) {
      expect(everyKey).not.toContain(field);
    }
    expect([...refsOf(registrationSchema), ...refsOf(camperSchema)]).toEqual(['#/definitions/short_address']);
  });

  it('is in the UI schema', () => {
    expect(registrationUISchema.payment['ui:order']).not.toContain('payer_billing_address');
    expect(registrationUISchema.payment).not.toHaveProperty('payer_billing_address');
    expect(camperOrder).not.toContain('address_different_than_payer');
    expect(JSON.stringify(registrationUISchema)).not.toContain('"ui:field":"Address"');
  });
});

describe('carpool', () => {
  const carpool = camperSchema.properties.carpool;

  it('offers each answer by its value, titled as the form shows it', () => {
    expect(carpool.type).toBe('string');
    expect(carpool.oneOf).toEqual([
      { const: 'offer', title: 'I can offer a ride' },
      { const: 'need', title: 'I need a ride' },
      { const: 'either', title: 'I can either offer or join a carpool' },
      { const: 'none', title: 'I wish not to participate in a carpool' },
    ]);
    expect(Object.keys(carpoolOptions)).toEqual(carpool.oneOf.map(option => option.const));
  });

  it('starts as not taking part', () => {
    expect(carpool.default).toBe('none');
  });

  it('comes right after the camper\'s address', () => {
    expect(camperOrder.indexOf('carpool')).toBe(camperOrder.indexOf('camper_address') + 1);
  });
});
