# FundMates - Community Fund Manager

A full-stack application for managing community funds with contributions, loans, and member management.

## Tech Stack

### Backend
- **Framework**: Node.js + Express
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT
- **Validation**: Joi

### Frontend
- **Framework**: React 18.3.1 + Vite
- **Routing**: React Router DOM
- **Charts**: Chart.js
- **HTTP Client**: Axios

## Features

### 🔐 Authentication & Authorization
- Role-based access control (Admin, Record Manager, Record Keeper, Treasurer, Member)
- JWT-based authentication
- Protected routes

### 💰 Loan Management
- Create loan requests
- Approval workflow with multiple stages
- Loan disbursement tracking
- Active loan monitoring
- Guarantor system

### 📝 Contribution Management
- Monthly contribution tracking
- Verification and approval workflow
- Transaction ID support
- Multiple payment methods

### 👥 Member Management
- Create and manage members
- Role assignment
- User profile management
- Activity tracking

### 🔔 Notifications
- Real-time notification system
- Type-coded notifications (approved, rejected, disbursed, etc.)
- Read/unread status tracking

### 📊 Dashboard
- KPI metrics (Total members, Fund balance, Active loans, etc.)
- Recent activity tracking
- Statistics visualization

### 📈 Reports
- Loan reports
- Contribution reports
- Member reports
- CSV export functionality

### ⚙️ Settings
- Profile management
- Password change
- User preferences

## Setup

### Backend Setup

```bash
cd fundmates-backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev
```

Backend runs on: `http://localhost:4000`

### Frontend Setup

```bash
cd fundmates-frontend
npm install
npm run dev
```

Frontend runs on: `http://localhost:5173`

## Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/fundmates
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d
PORT=4000
FRONTEND_URL=http://localhost:5173
```

## Default User Roles

- **Admin**: Full access to all features
- **Record Manager**: Can manage members, approve loans and contributions
- **Record Keeper**: Can verify contributions
- **Treasurer**: Can approve and disburse loans
- **Member**: Can create loans and contributions, view their own data

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `PATCH /api/auth/profile` - Update profile
- `PATCH /api/auth/change-password` - Change password

### Members
- `GET /api/members` - Get all members
- `POST /api/members` - Create member
- `GET /api/members/:id` - Get member by ID
- `PATCH /api/members/:id` - Update member
- `DELETE /api/members/:id` - Delete member

### Loans
- `GET /api/loans` - Get all loans
- `POST /api/loans` - Create loan request
- `GET /api/loans/:id` - Get loan by ID
- `PATCH /api/loans/:id/approve` - Approve loan
- `PATCH /api/loans/:id/reject` - Reject loan
- `PATCH /api/loans/:id/disburse` - Disburse loan

### Contributions
- `GET /api/contributions` - Get all contributions
- `POST /api/contributions` - Create contribution
- `GET /api/contributions/:id` - Get contribution by ID
- `PATCH /api/contributions/:id/verify` - Verify contribution
- `PATCH /api/contributions/:id/approve` - Approve contribution
- `PATCH /api/contributions/:id/reject` - Reject contribution

### Notifications
- `GET /api/notifications` - Get all notifications
- `GET /api/notifications/unread` - Get unread notifications
- `PATCH /api/notifications/:id/read` - Mark as read
- `PATCH /api/notifications/read-all` - Mark all as read

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/loans` - Get loan statistics
- `GET /api/dashboard/contributions` - Get contribution statistics

### Reports
- `GET /api/reports/loans` - Generate loan report
- `GET /api/reports/contributions` - Generate contribution report
- `GET /api/reports/members` - Generate member report

## Project Structure

```
fundmates-backend/
├── src/
│   ├── config/          # Database and config files
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Auth, validation, error handling
│   ├── models/          # Mongoose models
│   ├── routes/          # Express routes
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   └── index.js         # Entry point
├── package.json
└── .env

fundmates-frontend/
├── src/
│   ├── components/      # Reusable components
│   ├── context/         # React context (Auth)
│   ├── pages/           # Page components
│   ├── services/        # API services
│   ├── styles/          # CSS files
│   ├── utils/           # Helper functions
│   ├── App.jsx          # Main app component
│   └── main.jsx         # Entry point
├── public/
├── package.json
└── vite.config.js
```

## Development

- Backend runs with `nodemon` for hot-reload
- Frontend runs with Vite for instant HMR
- MongoDB must be running locally or provide connection URI

## License

MIT
