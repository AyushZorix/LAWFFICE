# ⚖️ Lawffice - Professional Case Management Platform

A comprehensive web application designed specifically for attorneys to manage their cases efficiently. The platform provides full CRUD operations, advanced search and filtering, authentication, analytics dashboard, hearing reminders, and a priority-based "Today's List" feature.

## 🚀 Features

### ✅ Core Features
- **Full CRUD Operations**: Create, Read, Update, and Delete cases
- **Authentication System**: Secure login and registration for attorneys
- **Dashboard Analytics**: Visual insights into case statistics
- **Search Functionality**: Search cases by case number, client name, case title, or court
- **Filter by Status**: Filter cases as Active or Closed
- **Case Type Classification**: Categorize cases (Criminal, Civil, Family, Corporate, Property, Tax, Labor, Constitutional, Other)
- **Hearing Reminders**: Get notified about upcoming hearings with urgency indicators
- **Today's Priority List**: Select cases to focus on today with priority levels (High, Medium, Low)

### 📊 Dashboard Features
- Total cases count
- Active vs Closed cases statistics
- Upcoming hearings count (7 days)
- Cases distribution by type (Pie Chart)
- Recent cases list
- Quick access to all features

### 🔔 Reminders System
- Today's hearings with URGENT badge
- Tomorrow's hearings
- This week's hearings
- All upcoming hearings
- Time remaining until hearing
- Court and judge information

### 📋 Today's List
- Priority-based task management
- Select cases from active cases
- Add task descriptions
- Mark tasks as complete/incomplete
- Progress tracking
- Remove from priority list

## 🛠️ Tech Stack

### Backend
- **Node.js** with **Express.js**
- **MongoDB** with **Mongoose**
- **JWT** for authentication
- **bcryptjs** for password hashing
- **express-validator** for input validation

### Frontend
- **React.js** with Hooks
- **React Router** for navigation
- **Axios** for API calls
- **Recharts** for data visualization
- **React Toastify** for notifications
- **date-fns** for date formatting

## 📁 Project Structure

```
attorney-dashboard/
├── server/
│   ├── models/
│   │   ├── Attorney.js          # Attorney user model
│   │   ├── Case.js              # Case model
│   │   └── PriorityCase.js      # Today's list model
│   ├── routes/
│   │   ├── auth.js              # Authentication routes
│   │   ├── cases.js             # Case CRUD routes
│   │   ├── priority.js          # Priority list routes
│   │   └── dashboard.js         # Dashboard & reminders routes
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   └── server.js                # Express server setup
├── client/
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── components/
│       │   ├── Navbar.js/css    # Navigation bar
│       │   ├── PrivateRoute.js  # Route protection
│       │   └── CaseModal.js/css # Add/Edit case modal
│       ├── pages/
│       │   ├── Login.js         # Login page
│       │   ├── Register.js      # Registration page
│       │   ├── Dashboard.js/css # Main dashboard
│       │   ├── Cases.js/css     # Cases list with filters
│       │   ├── CaseDetail.js/css# Single case details
│       │   ├── TodaysList.js/css# Priority list
│       │   └── Reminders.js/css # Hearing reminders
│       ├── utils/
│       │   └── api.js           # Axios configuration
│       ├── App.js               # Main app component
│       └── index.js             # Entry point
├── .env                         # Environment variables
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Installation & Setup

### Prerequisites
- **Node.js** (v14 or higher)
- **MongoDB** (local or MongoDB Atlas)
- **npm** or **yarn**

### Step 1: Clone or Navigate to Project Directory
```bash
cd /Users/ayushbhandari/medi
```

### Step 2: Install Backend Dependencies
```bash
npm install
```

### Step 3: Install Frontend Dependencies
```bash
cd client
npm install
cd ..
```

### Step 4: Configure Environment Variables
The `.env` file is already created. Update if needed:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/attorney-dashboard
JWT_SECRET=your_jwt_secret_key_change_this_in_production
NODE_ENV=development
```

**Important**: Change `JWT_SECRET` to a random secure string in production!

### Step 5: Start MongoDB
If using local MongoDB:
```bash
# macOS (if installed via Homebrew)
brew services start mongodb-community

# Or manually
mongod --dbpath /path/to/your/data/directory
```

Or use **MongoDB Atlas** (cloud):
1. Create a free cluster at https://www.mongodb.com/cloud/atlas
2. Get your connection string
3. Replace `MONGODB_URI` in `.env` with your Atlas connection string

### Step 6: Run the Application

**Option 1: Run Both (Backend + Frontend) Separately**

Terminal 1 - Start Backend:
```bash
npm run dev
```

Terminal 2 - Start Frontend:
```bash
npm run client
```

**Option 2: Quick Installation Script**
```bash
npm run install-all
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 📱 Usage Guide

### 1. Register an Account
- Go to http://localhost:3000
- Click "Register here"
- Fill in your details (name, email, password, bar number, firm)
- Click "Register"

### 2. Login
- Enter your email and password
- Click "Login"

### 3. Dashboard
- View statistics (total cases, active, closed, upcoming hearings)
- See cases by type chart
- View upcoming hearings
- Access recent cases

### 4. Manage Cases
- Click "Cases" in navigation
- Click "+ Add New Case" to create a case
- Fill in all required details:
  - Case number
  - Client name
  - Case title
  - Case type
  - Court
  - Filing date
  - Next hearing date (optional)
  - Judge, opposing counsel, description, notes (optional)
- Click "Create Case"

### 5. Search and Filter Cases
- Use the search bar to search by case number, client, title, or court
- Filter by Status (Active/Closed)
- Filter by Case Type
- Click "Clear Filters" to reset

### 6. View Case Details
- Click on any case number to view full details
- Edit or delete the case from the detail page

### 7. Today's Priority List
- Click "Today's List" in navigation
- Click "+ Add to Today's List"
- Select a case from your active cases
- Choose priority level (High, Medium, Low)
- Add a task description (optional)
- Check off tasks as you complete them
- Track your progress for the day

### 8. Hearing Reminders
- Click "Reminders" in navigation
- View hearings categorized by urgency:
  - TODAY's hearings (red - urgent)
  - Tomorrow's hearings (yellow)
  - This week's hearings
  - All upcoming hearings
- See time remaining until each hearing

## 🔐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new attorney
- `POST /api/auth/login` - Login attorney
- `GET /api/auth/me` - Get current attorney (protected)

### Cases
- `GET /api/cases` - Get all cases (with search/filter)
- `GET /api/cases/:id` - Get single case
- `POST /api/cases` - Create new case
- `PUT /api/cases/:id` - Update case
- `DELETE /api/cases/:id` - Delete case

### Priority List (Today's List)
- `GET /api/priority` - Get today's priority list
- `POST /api/priority` - Add case to priority list
- `PUT /api/priority/:id` - Update priority case
- `DELETE /api/priority/:id` - Remove from priority list

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/reminders` - Get hearing reminders

## 🎨 Design Features

- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean, professional interface
- **Color-Coded Priority**: Visual indicators for urgency
- **Toast Notifications**: User feedback for all actions
- **Loading States**: Clear feedback during API calls
- **Intuitive Navigation**: Easy to navigate between features

## 🔒 Security Features

- Password hashing with bcryptjs
- JWT token-based authentication
- Protected API routes
- Input validation
- Secure HTTP-only practices

## 📝 Case Types Supported

- Criminal
- Civil
- Family
- Corporate
- Property
- Tax
- Labor
- Constitutional
- Other

## 🎯 Priority Levels

- **High**: Red indicator - Critical tasks
- **Medium**: Yellow indicator - Important tasks
- **Low**: Green indicator - Standard tasks

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check `MONGODB_URI` in `.env`
- For Atlas, ensure IP is whitelisted

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: It will prompt to use a different port

### Module Not Found
- Run `npm install` in root directory
- Run `npm install` in client directory

## 📄 License

This project is open source and available for personal and commercial use.

## 👨‍💻 Author

Created for attorneys to manage their cases efficiently.

## 🙏 Acknowledgments

- Built with React and Express
- Icons from Unicode emojis
- Charts powered by Recharts

---

**Happy Case Managing! ⚖️**
