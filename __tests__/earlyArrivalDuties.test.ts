import { describe, expect, it } from '@jest/globals';

import camperAdminAttributes from '../camperAdminAttributes.ts';
import emails from '../emails.ts';
import reports from '../reports.ts';

// #47: the Registration volunteer Yes/No became a free-text Early Arrival
// Duties box. A camper has duties when it isn't blank.
const templates = [
  ...reports.map(report => [report.title, report.template] as const),
  ...emails.map(email => [email.name, email.body] as const),
];

describe('Early Arrival Duties', () => {
  it('is a text box for the registrar', () => {
    const field = camperAdminAttributes.early_arrival_duties;
    expect(field.data).toMatchObject({ type: 'string', title: 'Early Arrival Duties' });
    expect(field.data).not.toHaveProperty('default');
    expect(field.ui).toEqual({ 'ui:widget': 'textarea' });
  });

  it('replaces the Registration volunteer Yes/No', () => {
    expect(camperAdminAttributes).not.toHaveProperty('registration_volunteer');
  });

  it.each(templates)('is what %s reads, not the old Yes/No', (_name, template) => {
    expect(template).not.toMatch(/registration_volunteer/);
  });

  // A blank or space-only box is no duties: "  " is truthy in Jinja, so each
  // check trims it first. Each place that reads the box, line by line.
  const DUTIES = '(camper.admin_attributes.early_arrival_duties or \'\') | trim';
  const READS: [string, string[]][] = [
    ['Camper Info Email', [
      // the "come early and help" paragraph, only for campers with duties
      '{% if (admin.early_arrival_duties or \'\') | trim -%}',
    ]],
    ['Registration Volunteers', [
      `{% for camper in campers | sort(attribute="attributes.last_name") if ${DUTIES} -%}`,
    ]],
    ['All reg workers', [
      `{% for camper in campers | sort(attribute='attributes.last_name') if ${DUTIES} or 'Registration' in (camper.registration.registration_type.label if camper.registration.registration_type else '') -%}`,
    ]],
    ['Name Badges', [
      `{%- set badge_title = 'Reg Volunteer' if ${DUTIES} else '' -%}`,
    ]],
    ['Values for July Email', [
      `{{- ${DUTIES} | csv }},`,
    ]],
  ];

  it('is read only where listed', () => {
    expect(templates.filter(([, t]) => t.includes('early_arrival_duties')).map(([name]) => name).sort())
      .toEqual(READS.map(([name]) => name).sort());
  });

  it.each(READS)('%s treats a blank box as no duties', (name, checks) => {
    const lines = templates.find(([n]) => n === name)![1].split('\n').map(line => line.trim());
    for (const check of checks) expect(lines).toContain(check);
  });
});
