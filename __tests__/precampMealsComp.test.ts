import { describe, expect, it } from '@jest/globals';

import camperAdminAttributes from '../camperAdminAttributes.ts';
import emails from '../emails.ts';
import reports from '../reports.ts';

// #50: Comped pre-camp meals became a choice of which meals are comped
const templates = [
  ...reports.map(report => [report.title, report.template] as const),
  ...emails.map(email => [email.name, email.body] as const),
].filter(([, template]) => template.includes('precamp_meals_comp'));

// How each template turns the field into 'All meals', 'Dinner only' or ''
const NORMALIZE = [
  '{%- set comp = camper.admin_attributes.precamp_meals_comp -%}',
  '{%- set comp = \'All meals\' if comp is sameas true else comp -%}',
  '{%- set comp = comp if comp in [\'All meals\', \'Dinner only\'] else \'\' -%}',
];

describe('Comped pre-camp meals', () => {
  it('is a choice of All meals, Dinner only or None, None until chosen', () => {
    const field = camperAdminAttributes.precamp_meals_comp;
    expect(field.data).toEqual({
      type: 'string',
      title: 'Comped pre-camp meals',
      enum: ['All meals', 'Dinner only', 'None'],
      default: 'None',
    });
  });

  it('is read by the reports that show who is comped', () => {
    expect(templates.map(([name]) => name).sort()).toEqual(['Confirmation Email Info', 'Registration Volunteers']);
  });

  // "None" is truthy in Jinja: a template that only asked whether the field
  // was set would comp every camper
  it.each(templates)('%s reads it only through the choice, so "None" is no comp', (_name, template) => {
    const lines = template.split('\n').map(line => line.trim());
    for (const line of NORMALIZE) expect(lines).toContain(line);
    const uses = lines.filter(line => line.includes('precamp_meals_comp') && !line.startsWith('{#'));
    expect(uses).toEqual([NORMALIZE[0]]);
  });

  // What each report prints for the choice: the comp, with "(dinner only)" if
  // only dinner is comped
  it.each([
    ['Confirmation Email Info', '{%- set comp_reason = (\'gift\' if comp == \'All meals\' else \'gift (dinner only)\') if comp else comp_reason -%}'],
    ['Registration Volunteers', '{%- if comp -%}{%- set comp_reason = \'lark\' if comp == \'All meals\' else \'lark (dinner only)\' -%}{%- endif -%}'],
  ])('%s labels all meals and dinner only apart', (name, label) => {
    const lines = templates.find(([n]) => n === name)![1].split('\n').map(line => line.trim());
    expect(lines).toContain(label);
  });
});
