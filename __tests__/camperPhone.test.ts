import { describe, expect, it } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import camperSchema from '../camperSchema.ts';
import { confirmation_email_template as confirmationEmail } from '../confirmationEmailTemplate.ts';
import registrationSchema from '../registrationSchema.ts';
import registrationUISchema from '../registrationUISchema.ts';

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

describe('a camper\'s phone', () => {
  const { phone } = camperSchema.properties;

  it('is required', () => {
    expect(camperSchema.required).toContain('phone');
  });

  it('keeps Camphoric\'s phone format: "+" and digits, at most 20', () => {
    expect(phone).toEqual({ title: 'Camper phone', type: 'string', maxLength: 20, pattern: '^\\+[0-9]+$' });
  });

  it('uses Camphoric\'s phone widget, right after the camper\'s email', () => {
    const items = registrationUISchema.campers.items;
    expect(items.phone).toEqual({ 'ui:widget': 'PhoneInput' });
    const order = items['ui:order'];
    expect(order.indexOf('phone')).toBe(order.indexOf('email') + 1);
  });
});

describe('the registration', () => {
  it('asks for no payer or billing details', () => {
    expect(registrationSchema.properties).not.toHaveProperty('payment');
    expect(registrationSchema.required).toEqual(['campers']);
    const everyKey = [...keysOf(registrationSchema), ...keysOf(registrationUISchema)];
    expect(everyKey.filter(key => /payer|billing|^payment$/i.test(key))).toEqual([]);
    expect(registrationUISchema['ui:order']).not.toContain('payment');
    expect(JSON.stringify(registrationUISchema)).not.toContain('camphoric-payment');
  });

  it('still takes the registrant\'s email, which Camphoric adds and sends the confirmation to', () => {
    expect(registrationUISchema['ui:order'][0]).toBe('registrant_email');
  });

  it('greets the first camper in the confirmation email', () => {
    expect(confirmationEmail).not.toMatch(/payer|attributes\.payment/);
    expect(confirmationEmail).toContain('{%- set first = ((campers | first).attributes if campers else {}) %}');
    expect(confirmationEmail).toContain('Dear {{ first.first_name }} {{ first.last_name }},');
  });
});

describe('the reports', () => {
  const dir = fileURLToPath(new URL('../reports/', import.meta.url));

  // An older registration's billing details are read only as a fallback, with
  // get() and the question's name in a variable, as it isn't on the form now
  it('read billing details only by get(), as an older registration\'s fallback', () => {
    for (const file of readdirSync(dir).filter(name => name.endsWith('.j2'))) {
      const text = readFileSync(dir + file, 'utf8');
      const direct = /attributes\.payment\b|\.payer_(first_name|last_name|number|billing)/.test(text);
      expect({ file, direct }).toEqual({ file, direct: false });
    }
  });
});
