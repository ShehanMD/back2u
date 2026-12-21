# 🎓 Back2U – Campus Lost & Found Web Application

**Back2U** is a web-based Campus Lost & Found platform designed to help university students report lost belongings, share found items, and reconnect people with their belongings.

The platform provides a centralized space where students can create lost and found posts, submit requests, communicate with item owners, and receive real-time notifications.

## ✨ Key Features

### 🔐 Authentication & User Management
- Sign up and sign in using email and password.
- Google Sign-In integration.
- Email verification.
- User profile management.

### 📦 Lost & Found Management
- Create and manage lost and found posts.
- Upload item images.
- Browse, search, and filter available listings.
- Submit claim requests for lost items.
- Report items that have been found.
- Accept or reject requests.
- Update item statuses.

### 💬 Messaging & Notifications
- Private messaging between users.
- Real-time message synchronization.
- Conversation management.
- In-app notifications for new messages and item requests.
- Unread message indicators.

### 🛠️ Admin Dashboard
- Dedicated administrative dashboard.
- Manage users and item listings.
- Monitor and maintain platform activities.

## 🧰 Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Animations | Motion |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Image Hosting | Cloudinary |
| Version Control | Git & GitHub |
| CI Pipeline | GitHub Actions |

## ⚙️ Getting Started

Follow these steps to run Back2U locally.

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- npm
- [Git](https://git-scm.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/ShehanMD/back2u.git
```

### 2. Navigate to the Project Directory

```bash
cd back2u
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and add your Firebase configuration:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

Replace the placeholder values with your Firebase project credentials.

**Firebase Setup:**
- Enable Email/Password and Google authentication providers.
- Configure Cloud Firestore.
- Apply the required Firestore Security Rules.

**Cloudinary Setup:**

Configure your Cloudinary account and unsigned upload preset for item image uploads. Make sure the upload configuration in the project matches your Cloudinary settings.

### 5. Run the Development Server

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## 🔄 Continuous Integration (CI)

Back2U uses **GitHub Actions** to automate the Continuous Integration workflow.

Whenever code changes are pushed to the GitHub repository, the workflow automatically:

1. Installs project dependencies.
2. Runs ESLint to check code quality.
3. Builds the application to identify build errors.

This helps maintain code quality and detect potential issues during development.

## 🎯 Project Goal

The main goal of Back2U is to make the lost-and-found process within a university community simpler and more efficient.

By bringing lost and found listings, requests, messaging, and notifications together in one platform, Back2U helps students communicate and work together to return belongings to their rightful owners.

## 👨‍💻 Developer

Developed as a project to explore and apply practical concepts in modern web development, Firebase integration, real-time communication, and Continuous Integration.

**GitHub Repository:** [ShehanMD/Back2U](https://github.com/ShehanMD/back2u)

---

⭐ **If you find this project useful, feel free to explore the repository and share your feedback!**
