# TODO: Fix Data Consistency on Dashboards

## Completed Steps
- [x] Analyzed the project structure and identified the root cause: Frontend dashboards do not refresh data on MetaMask account changes.
- [x] Updated `public/js/donor-dashboard.js` to add event listener for 'accountsChanged' and refresh `loadCampaigns()` and `loadHistory()` when account is valid.
- [x] Updated `public/js/npo-dashboard.js` to add event listener for 'accountsChanged' and refresh `loadMyCampaigns()` when account is valid.
- [x] Added debugging console logs to `loadCampaigns()`, `loadHistory()`, and `loadMyCampaigns()` to help diagnose the issue.
- [x] Added additional debugging logs for token and authorization headers to check if authentication is being sent correctly.
- [x] Fixed Web3 initialization issue by adding checks for `window.app.initialized` before using the contract in both dashboard files.

## Next Steps
- [ ] Test the changes by switching MetaMask accounts and verifying that dashboard data refreshes consistently for both donor and charity dashboards.
- [ ] Ensure no other parts of the application are affected by the changes.
