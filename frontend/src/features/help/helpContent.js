// Help topics (UX-08, S1-42). Each topic lists the roles it applies to ('all' for everyone).
import { ROLES } from '../../lib/roles';

export const helpTopics = [
  {
    id: 'login',
    title: 'Logging in',
    roles: 'all',
    steps: [
      'Open the ReliefGrid AI portal and enter the email address your administrator registered for you.',
      'Enter your password and select Log in.',
      'If the details are wrong you will see “Incorrect email or password”. For security, the message does not say which one was wrong.',
      'After a correct password, check your email for a six-digit login code (see “Entering your login code”).',
    ],
  },
  {
    id: 'otp',
    title: 'Entering your login code',
    roles: 'all',
    steps: [
      'Open the email titled “Your ReliefGrid AI login code”.',
      'Type the six digits into the code box and select Verify and continue.',
      'The code expires after 10 minutes. After three wrong codes the login is locked and you must log in again to get a new code.',
    ],
  },
  {
    id: 'verify',
    title: 'Activating a new account',
    roles: 'all',
    steps: [
      'When your account is created you receive an email titled “Verify your ReliefGrid AI account”.',
      'Open the link within 24 hours, choose a password that meets the rules shown, and select Activate account.',
      'If the link has expired, enter your email on the verification page and select Send a new link.',
    ],
  },
  {
    id: 'reset',
    title: 'Resetting a forgotten password',
    roles: 'all',
    steps: [
      'On the login page, select “Forgot your password?”.',
      'Enter your email address. If an active account uses it, a reset link arrives within two minutes.',
      'Open the link within 24 hours. It works once.',
      'Choose a new password. You cannot reuse your current password or one of your last five.',
    ],
  },
  {
    id: 'dashboard',
    title: 'Using your dashboard',
    roles: 'all',
    steps: [
      'After logging in you land on the dashboard for your role. The menu on the left only shows the modules your role can use.',
      'Announcements from your NGO appear on the dashboard. Select “Show archive” on the Announcements page to see expired ones.',
      'If your role changes, the new menu and dashboard appear the next time you log in.',
    ],
  },
  {
    id: 'session',
    title: 'Automatic logout',
    roles: 'all',
    steps: [
      'You are logged out after 30 minutes without activity.',
      'Two minutes before, a warning shows a countdown. Select Stay signed in to continue.',
      'If you have unsaved changes in a form, the warning tells you so. Save your work before stepping away.',
    ],
  },
  {
    id: 'profile',
    title: 'Updating your profile',
    roles: 'all',
    steps: [
      'Open My profile from the menu.',
      'Change your name, organization or phone number and select Save changes.',
      'Your email and role can only be changed by a system administrator.',
    ],
  },
  {
    id: 'accounts',
    title: 'Creating and managing accounts',
    roles: [ROLES.SYSTEM_ADMIN],
    steps: [
      'Open Create account, fill in the name, email, role and organization, and select Create account.',
      'The person receives a verification email and sets their own password.',
      'Open Accounts to suspend, reactivate or change the role of an account. Suspended users cannot log in and see a clear message.',
      'Accounts are never deleted, so their history stays in the audit log.',
    ],
  },
  {
    id: 'audit',
    title: 'Reviewing the audit log',
    roles: [ROLES.SYSTEM_ADMIN],
    steps: [
      'Open Audit log from the Administration menu.',
      'Filter by user email, module, action and date range, then select Apply.',
      'Use the column headers to sort and the filter boxes under them to narrow the list.',
      'Select Export CSV to download the current selection. Entries cannot be edited or deleted.',
    ],
  },
  {
    id: 'announcements',
    title: 'Posting announcements',
    roles: [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN],
    steps: [
      'Open Announcements and fill in the title and message.',
      'Optionally set an expiry date. After that date the announcement moves to the archive.',
      'Select Post announcement. It appears on every user’s dashboard straight away.',
    ],
  },
  {
    id: 'incidents',
    title: 'Creating and managing incidents',
    roles: [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN],
    steps: [
      'Open Incidents and select New incident. Fill in the form, drop a pin on the map and select Create incident.',
      'The incident page shows the severity score and the points behind it. Select Change level to adjust it with a reason.',
      'Move the incident through Reported, Active, Contained and Resolved with the button in the Status box. Steps cannot be skipped or undone.',
      'Select Assign people to add coordinators and warehouse managers. They are notified by email and in the portal.',
      'Open Incident map to see every open incident. Resolved incidents leave the map but can still be searched.',
    ],
  },
  {
    id: 'incident-notes',
    title: 'Adding notes to an incident',
    roles: [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN, ROLES.FIELD_COORDINATOR, ROLES.WAREHOUSE_MANAGER],
    steps: ['Open an incident assigned to you and select the Notes tab.', 'Type your note and select Add note. Notes cannot be edited or deleted.', 'The Timeline tab lists everything that happened, and can be exported as CSV.'],
  },
  {
    id: 'requests',
    title: 'Handling relief requests',
    roles: [ROLES.SYSTEM_ADMIN, ROLES.NGO_ADMIN],
    steps: [
      'Requests from the public form appear in Relief requests and on the Request dashboard by themselves.',
      'Use the search and filters to narrow the queue. They stay set while you move between pages.',
      'Open a request, check it and select Mark as verified. Then select Assign and choose a coordinator.',
      'The coordinator gets an email and sees the request under My tasks.',
    ],
  },
  {
    id: 'availability',
    title: 'Setting your availability',
    roles: [ROLES.VOLUNTEER],
    steps: ['Use the switch under My availability on your dashboard.', 'Coordinators see the change straight away.'],
  },
  {
    id: 'warehouses',
    title: 'Setting up warehouses',
    roles: [ROLES.SYSTEM_ADMIN],
    steps: ['Open Warehouses and select New warehouse.', 'Enter the name, address, capacity and manager, and drop a pin on the map.', 'Deactivate a warehouse that is no longer used. Its records are kept.'],
  },
  {
    id: 'stock',
    title: 'Recording stock',
    roles: [ROLES.WAREHOUSE_MANAGER],
    steps: [
      'Open Record stock, choose the warehouse and Stock-in or Stock-out.',
      'Type at least two letters of the item name or its code and choose it from the list.',
      'Enter the quantity and a reference, then select Save transaction.',
      'To correct a mistake, open the item from Inventory and select Reverse next to the entry.',
    ],
  },
];
