# Use one deployable app for the pilot

Use one TypeScript web app with server-owned calculations and a transactional relational database. Keep the reused calculations independent of the UI and storage so the dashboard and export can use the same financial rules, and use database transactions to keep import posting, linked transfers, and correction evidence consistent. This fits an invite-only pilot with an operator-reviewed market dataset and a direct CSV download.

React Router loaders and actions validate requests and call server workflows. The workflows load authorized evidence, invoke the financial core, and pass calculated results to React. Use a database role subject to row-level security and workspace-scoped constraints to reinforce the app’s active ownership checks.
