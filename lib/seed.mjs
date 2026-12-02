export const members = [
  { id: 'sanath', name: 'Sanath', initials: 'SP', role: 'Team lead & product testing', color: '#e4efe9', ink: '#266348' },
  { id: 'nandana', name: 'Nandana', initials: 'NA', role: 'Frontend & traveller experience', color: '#eee6fc', ink: '#7851ad' },
  { id: 'jishnu', name: 'Jishnu', initials: 'JI', role: 'Backend & security', color: '#e1ecfa', ink: '#3964a0' },
  { id: 'aswin', name: 'Aswin', initials: 'AS', role: 'Provider & admin workflows', color: '#fae9dc', ink: '#9e6237' },
  { id: 'nihal', name: 'Nihal', initials: 'NI', role: 'Payments & release engineering', color: '#def0f0', ink: '#317879' },
  { id: 'sreethu', name: 'Sreethu', initials: 'SR', role: 'Quality assurance & content', color: '#f8e4ec', ink: '#a24b70' },
];

const plans = [
 ['Confirm the pilot scope', 'sanath', 'sreethu', 'Product', 'High', 'Choose the pilot location, initial services and target travellers.', ['Record the launch location', 'List included and deferred services', 'Share the agreed scope with the team']],
 ['Prioritize the first sprint', 'sanath', 'aswin', 'Product', 'High', 'Consolidate the audit findings into a small, ordered set of tasks.', ['Review findings from all six owners', 'Assign an owner and reviewer to every selected task', 'Agree on deadlines with each owner']],
 ['Define commercial decisions', 'sanath', 'nihal', 'Product', 'High', 'Document proposed fees, deposit, cancellation terms and contracting business. Resolve these before live payments.', ['Document fee proposal', 'Record deposit and cancellation decisions', 'Identify decisions needing professional advice']],
 ['Audit discovery and search', 'nandana', 'sreethu', 'Frontend', 'High', 'Test destination search, filters, offering details and empty or error states on mobile and desktop.', ['Search results match the destination', 'Filters and price units are consistent', 'Record reproducible issues with screenshots']],
 ['Verify enquiry details survive login', 'nandana', 'jishnu', 'Frontend', 'High', 'Check that dates, destination and guest count are preserved when a visitor signs in.', ['Draft details survive sign-in', 'Submission creates one enquiry', 'Confirmation displays a real enquiry reference']],
 ['Review mobile and keyboard usability', 'nandana', 'sreethu', 'Frontend', 'Medium', 'Review navigation, forms and dialogs at mobile and desktop sizes.', ['Test at 390px and 1280px widths', 'Verify keyboard focus and dialog close controls', 'Check labels and readable error messages']],
 ['Verify the staging database baseline', 'jishnu', 'nihal', 'Backend', 'High', 'Compare the repository migrations with a dedicated staging database. Do not run seed or reset commands against production.', ['Confirm the staging target', 'Record migration differences', 'Document required environment variable names without secrets']],
 ['Audit permissions and document access', 'jishnu', 'aswin', 'Security', 'High', 'Verify traveller, provider, staff and anonymous access rules using separate test accounts.', ['Users cannot read another user’s private records', 'Unapproved providers cannot publish', 'Provider documents require authorized access']],
 ['Implement and verify staff MFA', 'jishnu', 'nihal', 'Security', 'High', 'Complete staff MFA enforcement in the UI and database authorization after the baseline audit.', ['Enrollment and challenge flow work', 'Staff operations require the expected assurance level', 'Test bypass attempts with a non-MFA staff session']],
 ['Audit provider onboarding', 'aswin', 'jishnu', 'Provider', 'High', 'Check registration, document upload, pending status and approval or rejection.', ['Document upload is persisted', 'Pending providers see the correct status', 'Approval and rejection update access correctly']],
 ['Verify quotes and provider confirmation', 'aswin', 'sreethu', 'Provider', 'High', 'Test a provider quote through traveller acceptance and provider confirmation in staging.', ['Quote totals match line items', 'Traveller acceptance creates the expected booking', 'Provider confirmation updates the booking status']],
 ['Review admin and support controls', 'aswin', 'sanath', 'Admin', 'Medium', 'Check catalogue controls, provider decisions, bookings and support ticket updates.', ['Changes persist after refresh', 'Restricted controls are unavailable to non-staff', 'Support resolutions are visible and recorded']],
 ['Reproduce build and quality checks', 'nihal', 'jishnu', 'Release', 'High', 'Install the declared dependencies and reproduce lint, typecheck, unit tests and production build.', ['Record each command and result', 'Separate environment failures from code failures', 'Record the tested commit']],
 ['Plan the test payment integration', 'nihal', 'sanath', 'Payments', 'High', 'Map the existing simulated payment flow to a payment gateway test environment. Live collection remains outside this task.', ['Document server order creation and verified webhooks', 'Identify fee and refund dependencies', 'Specify duplicate webhook and failed-payment handling']],
 ['Document staging and deployment', 'nihal', 'aswin', 'Release', 'Medium', 'Create a repeatable staging deployment and rollback checklist.', ['Document build and environment setup', 'Verify SPA route refresh', 'Record a rollback procedure']],
 ['Create the shared test checklist', 'sreethu', 'sanath', 'QA', 'High', 'Cover the traveller, provider and admin journey with expected results and test accounts.', ['Include the complete booking journey', 'Include unauthorized access and failure cases', 'Link bugs to their originating test cases']],
 ['Audit launch catalogue content', 'sreethu', 'nandana', 'Content', 'Medium', 'Check real offering names, descriptions, price basis, images and provider information.', ['Record sources or provider confirmation', 'Identify placeholder and test listings', 'Check image permissions and price consistency']],
 ['Consolidate audit findings and retest fixes', 'sreethu', 'sanath', 'QA', 'High', 'Collect team findings, remove duplicate bug reports and verify each fix against its acceptance criteria.', ['Every bug has steps and an expected result', 'Each selected bug has an owner', 'Only verified fixes are marked done']],
];

export function initialState() {
 const now = new Date().toISOString();
 return {
  version: 1,
  workspace: { name: 'KUTO', sprint: 'Launch readiness', goal: 'Prove one complete booking journey in staging.', dailyNote: 'Audit first. Build on what already works.' },
  members,
  tasks: plans.map((p, i) => ({id: 'KUTO-' + String(i + 1).padStart(3, '0'), title:p[0], owner:p[1], reviewer:p[2], area:p[3], priority:p[4], description:p[5], checklist:p[6].map(text=>({text, done:false})), status: i % 3 === 0 ? 'Ready' : 'Backlog', due:'', blocked:false, blocker:'', evidence:'', comments:[], createdAt:now, updatedAt:now})),
  updates: [],
  activity: [{id:crypto.randomUUID(), at:now, text:'Workspace created with 18 proposed tasks. No work has been marked complete.'}],
 };
}
