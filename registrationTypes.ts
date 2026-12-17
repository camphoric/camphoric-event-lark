import type { RegistrationType } from '@camphoric/camphoric-event-import-spec';

// A registration type, before its invitation email is added
type RegTypeBase = Omit<RegistrationType, 'invitation_email_subject' | 'invitation_email_template'>;

import * as priceLists from './pricing/pricingLists.ts';
import pricing from './pricing/pricing.ts';
import { year } from './dates.ts';
import _ from 'lodash';

const { merge } = _;
// Invitation emails are Jinja (SPEC §8.4): `invitation` (recipient_name,
// recipient_email, code, register_url), `registration_type` and `event`.

const createCrewEmailTemplate = (regType: RegTypeBase) => `
Dear {{ invitation.recipient_name or invitation.recipient_email }},

You have been invited to join the following Lark Camp crew:

${regType.label}

[Please click here to register!]({{ invitation.register_url }})
${priceLists.crewCamp.includes(regType.name) ? `

You will be charged a non-refundable enrollment fee of $${pricing.crew_enrollment}.` : ''}

If you need a parking pass YOU MUST ADD ONE. This is not done automatically. If
you are not sure if you need one, add one.  It is easier to remove a pass than
add one at the last minute. ${(priceLists.freeParking.includes(regType.name) ? `
You will not be charged for a parking pass.` : '') || (priceLists.crewParking.includes(regType.name) ? `
As a member of Lark Camp's crew, you will only be charged $${pricing.crew_parking_pass}
for parking passes.` : '')}
${priceLists.freeMeals.includes(regType.name) ? `

You will not be charged for meals, please make sure to include a meal selection
in your registration.` : ''}
${priceLists.freeBadge.includes(regType.name) ? `

You will not be charged for a name badge, please make sure to include a name
badge in your registration.` : ''}

If you have a specific lodging request, please make a note in the lodging
preferences box. Please remember that lodging choices are first come/ first
served. We will do our best to accommodate your choice. If you need special
lodging that is not on the list, and you have cleared this with the registrar
already, please describe your needs in the lodging preferences box, and select
"Let registrar assign my lodging" as your lodging choice.  

If you do not have a payment amount due, select “pay by check” on the final step.  

If you have any other questions, please email us at
[registration@larkcamp.org](mailto:registration@larkcamp.org) or call
[707-397-5275](tel:707-397-5275)

All the best,

The LTA Lark Camp Committee

https://www.larkcamp.org

https://www.larktraditionalarts.org
`;

const crewEmailTemplateOverrides: Record<string, (regType: RegTypeBase) => string> = {
  'kitchen-full': () => `
Dear {{ invitation.recipient_name or invitation.recipient_email }},

Below is your personalized link to register for Lark Camp ${year} as Full Trade Kitchen Crew (includes kitchens, coffeehouses, & bakery).

[Please click here to register!]({{ invitation.register_url }})

NEVER REGISTERED IN THIS SYSTEM?

It is strongly advised you view the following tutorial if you have not registered before: 
[Crew Registration Tutorial](https://docs.google.com/presentation/d/1WVzKpV1GwBzJPK_p-CbBAv5Ok772VqO1-QEMxvCLTdY/present?slide=id.g22e59be6521_0_59)

If you have a specific lodging request, please make a note in the lodging
preferences box. Please remember that lodging choices are on a first come/ first
served basis. We will do our best to accommodate your choice. If you need special
lodging that is not on the list, and you have cleared this with the registrar
already, please describe your needs in the lodging preferences box, and select
"Let registrar assign my lodging" as your lodging choice.  

Your full trade covers your tuition and meals.
You will be charged a non-refundable enrollment fee of $${pricing.crew_enrollment}, and $${pricing.crew_parking_pass} for each
parking pass, plus a name badge if you add one. Pay what's due on the final step.

If you need a parking pass YOU MUST ADD ONE. This is not done automatically.

If you have any questions about registering, please email us at
[registration@larkcamp.org](mailto:registration@larkcamp.org) or call
[707-397-5275](tel:707-397-5275)

If you have questions about your work trade or shift, please contact: Rosemary and Jed: [larkkitchen@gmail.com](mailto:larkkitchen@gmail.com) or

Amy: [larkamy@gmail.com](mailto:larkamy@gmail.com)

All the best,

The LTA Lark Camp Committee

https://www.larkcamp.org

https://www.larktraditionalarts.org`,
  'kitchen-partial': () => `
Dear {{ invitation.recipient_name or invitation.recipient_email }},

Below is your personalized link to register  for Lark Camp ${year} as Partial Pay Kitchen Crew (includes kitchens, coffeehouses, & bakery).

[Please click here to register!]({{ invitation.register_url }})

NEVER REGISTERED IN THIS SYSTEM?

It is strongly advised you view the following tutorial if you have not registered before: 
[Crew Registration Tutorial](https://docs.google.com/presentation/d/1WVzKpV1GwBzJPK_p-CbBAv5Ok772VqO1-QEMxvCLTdY/present?slide=id.g22e59be6521_0_59)

If you have a specific lodging request, please make a note in the lodging
preferences box. Please remember that lodging choices are on a first come/ first
served basis. We will do our best to accommodate your choice. If you need special
lodging that is not on the list, and you have cleared this with the registrar
already, please describe your needs in the lodging preferences box, and select
"Let registrar assign my lodging" as your lodging choice.  

If you have any questions about registering, please email us at
[registration@larkcamp.org](mailto:registration@larkcamp.org) or call
[707-397-5275](tel:707-397-5275)
If you have questions about your work trade or shift, please contact: 

Rosemary and Jed: [larkkitchen@gmail.com](mailto:larkkitchen@gmail.com) or

Amy: [larkamy@gmail.com](mailto:larkamy@gmail.com)

All the best,

The LTA Lark Camp Committee

https://www.larkcamp.org

https://www.larktraditionalarts.org`,
  'late-registrant': () => `
Dear {{ invitation.recipient_name or invitation.recipient_email }},

You have been invited to register late to Lark Camp!

[Please click here to register!]({{ invitation.register_url }})

If you have any other questions, please email us at
[registration@larkcamp.org](mailto:registration@larkcamp.org) or call
[707-397-5275](tel:707-397-5275)

All the best,

The LTA Lark Camp Committee

https://www.larkcamp.org

https://www.larktraditionalarts.org`,
};

// The import schema caps a subject at 50 characters, which some labels overrun
const invitationSubjectOverrides: Record<string, string> = {
  'misc-staff-with-meals': 'Register for Lark Camp Misc. Staff with Meals',
};

const specialType = (regType: RegTypeBase): RegistrationType => ({
  ...regType,
  invitation_email_subject:
    invitationSubjectOverrides[regType.name] ?? `Register for Lark Camp ${regType.label}`,
  invitation_email_template:
    crewEmailTemplateOverrides[regType.name]
      ? crewEmailTemplateOverrides[regType.name](regType)
      : createCrewEmailTemplate(regType),
});

export const override_only_one_camper = {
  properties: {
    campers: {
      maxItems: 1,
    },
  },
};

// The name badge question's title for a type whose badge is free, in place of
// the camper schema's "I would like to purchase a name badge for $…"
export const FREE_BADGE_TITLE = 'I require a name badge (free)';

// Each camper must take a name badge, its "purchase" answered Yes (and so
// named, by the badge's own dependencies in camperSchema.ts), under a title
// that says it's free. Camphoric serves
// the camper schema as the registration schema's definitions.camper and deep
// merges this override into the registration schema (lists appended), so
// "name_badge" joins the camper's required fields.
export const override_requires_badge = {
  definitions: {
    camper: {
      required: ['name_badge'],
      properties: {
        name_badge: {
          required: ['purchase'],
          properties: {
            purchase: {
              title: FREE_BADGE_TITLE,
              const: true,
              default: true,
            },
          },
        },
      },
    },
  },
};

// The registration types' own overrides, and the badge override for each type
// that gets a free badge (pricing/pricingLists.ts), merged
const withOverrides = (regType: RegTypeBase): RegTypeBase => {
  if (!priceLists.freeBadge.includes(regType.name)) return regType;
  return {
    ...regType,
    registration_schema_overrides: merge(
      {},
      regType.registration_schema_overrides ?? {},
      override_requires_badge,
    ),
  };
};

export const regTypes: RegTypeBase[] = [
  { name: 'bus-driver', label: 'Bus Driver' },
  { name: 'cleanup-camp-1', label: 'Camp 1 cleanup crew', registration_schema_overrides: override_only_one_camper },
  { name: 'cleanup-camp-2', label: 'Camp 2 cleanup crew', registration_schema_overrides: override_only_one_camper },
  { name: 'cleanup-camp-3', label: 'Camp 3 cleanup crew', registration_schema_overrides: override_only_one_camper },
  { name: 'kitchen-full', label: 'Kitchen crew', registration_schema_overrides: override_only_one_camper },
  { name: 'kitchen-partial', label: 'Kitchen crew - partial pay', registration_schema_overrides: override_only_one_camper },
  { name: 'late-registrant', label: 'Late Registrant' },
  { name: 'management', label: 'Management', registration_schema_overrides: override_only_one_camper },
  { name: 'manager-guest', label: 'Manager Guest' },
  { name: 'misc-staff', label: 'Miscellaneous Staff', registration_schema_overrides: override_only_one_camper },
  { name: 'misc-staff-with-meals', label: 'Miscellaneous Staff with Meals', registration_schema_overrides: override_only_one_camper },
  { name: 'office-camp-1', label: 'Camp 1 office crew', registration_schema_overrides: override_only_one_camper },
  { name: 'office-camp-2', label: 'Camp 2 office crew', registration_schema_overrides: override_only_one_camper },
  { name: 'office-camp-3', label: 'Camp 3 office crew', registration_schema_overrides: override_only_one_camper },
  { name: 'community-care', label: 'Community Care', registration_schema_overrides: override_only_one_camper },
  { name: 'setup-teardown', label: 'Setup/teardown crew', registration_schema_overrides: override_only_one_camper },
  { name: 'talent', label: 'Talent Staff', registration_schema_overrides: override_only_one_camper },
  { name: 'talent-guest', label: 'Guest of Talent Staff' },
].map(withOverrides);

export default regTypes.map(specialType);
