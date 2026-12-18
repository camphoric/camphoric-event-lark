import type { RegistrationErrorMessages } from '@camphoric/camphoric-event-import-spec';

// The form's own validation messages, in place of the raw JSON-schema ones
// ("must be integer", "must match pattern …") that testers couldn't make sense
// of: { field path: { validation keyword: message } }, with "*" for an array
// index and the path "*" for the event-wide default of a keyword. A required
// field's path is the missing field's own.
export default {
  // Jed: a donation of 3.50 was "demanding an integer value"
  'lta_donation': {
    type: 'Please enter a whole number of dollars, e.g. 25.',
    minimum: 'Please enter a whole number of dollars, e.g. 25.',
  },
  // Mahati: pronouns over the limit gave "errors in the name badge field"
  'campers.*.name_badge.pronouns': {
    maxLength: 'Pronouns can be at most 15 characters.',
  },
  // A type with a free badge must take it (registrationTypes.ts), and gets this
  // for answering No
  'campers.*.name_badge.purchase': {
    const: 'Your name badge is free: please choose Yes.',
  },
  'campers.*.carpool_seats': {
    type: 'Please enter a number of people from 1 to 4.',
    minimum: 'Please enter a number of people from 1 to 4.',
    maximum: 'Please enter a number of people from 1 to 4.',
  },
  'campers.*.carpool_notes': {
    maxLength: 'Carpool notes can be at most 500 characters.',
  },
  // Madelyn: volunteering without credentials gave a page of errors
  'campers.*.good_samaritan.credentials': {
    required: 'Please list your credentials.',
  },
  'campers.*.good_samaritan.skills': {
    required: 'Please check at least one skill.',
    minItems: 'Please check at least one skill.',
  },
  // The phone fields have no message of their own: Camphoric's (v0.20.0) say
  // what's wrong with the number (cut short, not a number of its country,
  // too long), where one message here would cover them all (#38). Their
  // pattern can't fail for a number typed in, since the widget only gives "+"
  // and digits (#18). A saved number that isn't in that form (an imported
  // "(707) 397-5275") gets Camphoric's "Please enter this phone number again"
  // and its general "Please check the format of this answer".
  // (Camphoric checks the registrant's email with a pattern, too)
  'registrant_email': {
    format: 'Please enter a valid email address.',
    pattern: 'Please enter a valid email address.',
  },
  'campers.*.email': {
    format: 'Please enter a valid email address.',
  },
  // Removing the only camper gave "Camper Information: Please choose at least 1"
  'campers': {
    minItems: 'Please add at least one camper.',
  },
  '*': {
    required: 'This field is required.',
  },
} satisfies RegistrationErrorMessages;
