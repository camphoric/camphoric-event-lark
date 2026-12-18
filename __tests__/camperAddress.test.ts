import { describe, expect, it } from '@jest/globals';

import camperSchema, { carpoolDescription, carpoolOptions } from '../camperSchema.ts';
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
    expect(Object.keys(definitions)).not.toContain('address');
    const everyKey = new Set([...keysOf(registrationSchema), ...keysOf(camperSchema)]);
    for (const field of ['street_address', 'state_or_province', 'country', 'payer_billing_address']) {
      expect(everyKey).not.toContain(field);
    }
    expect([...refsOf(registrationSchema), ...refsOf(camperSchema)]).toEqual(['#/definitions/short_address']);
  });

  it('is in the UI schema', () => {
    expect(JSON.stringify(registrationUISchema)).not.toContain('payer_billing_address');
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

  it('says a match isn\'t guaranteed, and that contact details go to other carpoolers', () => {
    expect(carpool.description).toBe(carpoolDescription);
    expect(carpoolDescription).toBe('We\'ll do our best to match you with other campers, but we can\'t guarantee a match. '
      + 'By choosing to take part in a carpool, you agree that we may share your contact information with other carpool participants.');
  });

  it('starts as not taking part, and can\'t be left blank', () => {
    expect(carpool.default).toBe('none');
    expect(camperSchema.required).toContain('carpool');
  });

  it('comes right after the camper\'s address, then its seats and notes', () => {
    const at = camperOrder.indexOf('camper_address');
    expect(camperOrder.slice(at, at + 4)).toEqual(['camper_address', 'carpool', 'carpool_seats', 'carpool_notes']);
  });

  // The fields each answer adds, and those it requires
  const branches = camperSchema.dependencies.carpool.oneOf;
  const branchFor = (answer: string) => {
    const matching = branches.filter(branch => (branch.properties.carpool.enum as string[]).includes(answer));
    expect(matching).toHaveLength(1);
    const [branch] = matching;
    return {
      added: Object.keys(branch.properties).filter(name => name !== 'carpool'),
      required: 'required' in branch ? branch.required : [],
    };
  };

  it('has one branch for each answer', () => {
    expect(branches.flatMap(branch => branch.properties.carpool.enum).sort())
      .toEqual(Object.keys(carpoolOptions).sort());
  });

  it('asks a driver how many people, 1 to 4, and lets them add notes', () => {
    for (const answer of ['offer', 'either']) {
      expect(branchFor(answer)).toEqual({ added: ['carpool_seats', 'carpool_notes'], required: ['carpool_seats'] });
    }
    const seats = branches.find(branch => 'carpool_seats' in branch.properties)!.properties.carpool_seats;
    expect(seats).toEqual({
      type: 'integer', title: 'How many people can you accommodate?', minimum: 1, maximum: 4,
    });
  });

  it('lets someone who needs a ride add notes, but asks for no seats', () => {
    expect(branchFor('need')).toEqual({ added: ['carpool_notes'], required: [] });
  });

  it('asks nothing more of someone who won\'t carpool', () => {
    expect(branchFor('none')).toEqual({ added: [], required: [] });
  });

  it('takes notes as an optional text area', () => {
    const notes = branches.find(branch => 'carpool_notes' in branch.properties)!.properties.carpool_notes;
    expect(notes).toMatchObject({ type: 'string', maxLength: 500, title: 'Carpool notes' });
    expect(registrationUISchema.campers.items.carpool_notes['ui:widget']).toBe('textarea');
  });
});
