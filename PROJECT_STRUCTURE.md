# FundMates Project Structure

This document captures the current repository structure.

Note:
- Generated folders such as node_modules, dist, .vite, and .git are excluded.

## Root

- .gitignore
- SETUP_COMPLETE.md
- .vscode/
  - settings.json
- fundmates-backend/
- fundmates-frontend/

## Backend: fundmates-backend

- .env
- .env.example
- README.md
- package.json
- package-lock.json
- trusty-field-489508-a9-065f5ee788a8.json
- src/
  - index.js
  - config/
    - roles.js
  - controllers/
    - authController.js
    - contributionController.js
    - dashboardController.js
    - loanController.js
    - memberController.js
    - notificationController.js
    - reportsController.js
    - roleController.js
  - middleware/
    - auth.js
    - errorHandler.js
    - validate.js
  - models/
    - ActivityLog.js
    - Contribution.js
    - Loan.js
    - LoanPayment.js
    - Notification.js
    - Role.js
    - Transaction.js
    - User.js
    - UserRole.js
  - routes/
    - authRoutes.js
    - contributionRoutes.js
    - dashboardRoutes.js
    - loanRoutes.js
    - memberRoutes.js
    - notificationRoutes.js
    - reportsRoutes.js
    - roleRoutes.js
  - scripts/
    - initAdmin.js
    - migrateRoles.js
    - seed.js
  - services/
    - notificationService.js
    - rbacService.js
  - utils/
    - jwt.js

## Frontend: fundmates-frontend

- index.html
- package.json
- package-lock.json
- vite.config.js
- public/
- src/
  - main.jsx
  - App.jsx
  - components/
    - DashboardCards.css
    - DashboardCards.jsx
    - Layout.css
    - Layout.jsx
    - RoleSwitcher.jsx
    - Sidebar.css
    - Sidebar.jsx
    - Topbar.css
    - Topbar.jsx
    - dashboard/
      - AdminDashboard.jsx
      - MemberDashboard.jsx
      - RecordKeeperDashboard.jsx
      - TreasurerDashboard.jsx
  - context/
    - AuthContext.jsx
  - pages/
    - Contributions.jsx
    - Dashboard.css
    - Dashboard.jsx
    - ListPage.css
    - Loans.jsx
    - Login.css
    - Login.jsx
    - Members.jsx
    - Reports.css
    - Reports.jsx
    - Settings.css
    - Settings.jsx
  - services/
    - api.js
  - styles/
    - global.css
  - utils/
