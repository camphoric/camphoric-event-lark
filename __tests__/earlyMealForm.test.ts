import { describe, expect, it } from '@jest/globals';

import camperAdminAttributes from '../camperAdminAttributes.ts';
import emails from '../emails.ts';
import reports from '../reports.ts';

// #48: the registrar marks who has filled in the pre-camp meals sign-up form
describe('Early Meal Form Completed', () => {
  it('is a Yes/No for the registrar, No until marked', () => {
    const field = camperAdminAttributes.early_meal_form_completed;
    expect(field.data).toMatchObject({ type: 'boolean', title: 'Early Meal Form Completed', default: false });
    expect(field.ui).toEqual({ 'ui:enumNames': { false: 'No', true: 'Yes' } });
  });

  it('is a column of the Early Arrivals report', () => {
    const template = reports.find(report => report.title === 'Early Arrivals')!.template;
    expect(template).toMatch(/^first, last, crew, lodging, park, email, early_meal_form$/m);
    // the last field of each camper's row
    const rows = template.split('\n').filter(line => line.includes('early_meal_form_completed'));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatch(/^\s*\{\{ camper\.attributes\.first_name \| csv \}\},.*,\{\{ 'Yes' if camper\.admin_attributes\.early_meal_form_completed else 'No' \}\}$/);
  });

  it('stops the Camper Info Email asking a camper who signed up to sign up', () => {
    const body = emails.find(email => email.name === 'Camper Info Email')!.body;
    expect(body).toMatch(
      /\{% if admin\.early_meal_form_completed %\}[^{]*thank you!\{% else %\}\[Please plan on bringing your own food, or signing up for pre-camp meals here\]\(\{\{ vars\.precamp_meals_url \}\}\)\{% endif %\}/,
    );
  });
});
