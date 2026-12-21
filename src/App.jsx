
import { Routes, Route, useLocation } from "react-router";
import { AnimatePresence, motion } from "motion/react";

import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import ItemsPage from "./pages/ItemsPage";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import CreatePost from "./pages/CreatePost";
import MyPosts from "./pages/MyPosts";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./pages/AdminDashboard";
import ManagePosts from "./pages/ManagePosts";
import ManageUsers from "./pages/ManageUsers";
import UserStatusGuard from "./components/UserStatusGuard";
import ItemDetails from "./pages/ItemDetails";

import Messages from "./pages/Messages";
import Chat from "./pages/Chat";
import EditPost from "./pages/EditPost";


function App() {
  // Get the current URL location
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Navigation Bar */}
      <Navbar />

      <UserStatusGuard />

      {/* Page Transition Animation */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{
            duration: 0.25,
            ease: "easeInOut",
          }}
        >

          {/* Application Routes */}
          <Routes location={location}>

            {/* Home Page */}
            <Route
              path="/"
              element={<Home />}
            />

            {/* Items Page */}
            <Route
              path="/items"
              element={<ItemsPage />}
            />

            <Route
              path="/my-posts"
              element={<MyPosts />}
            />
            {/* Messages Inbox */}
            <Route
              path="/messages"
              element={<Messages />}
            />

            {/* Individual Conversation */}
            <Route
              path="/messages/:conversationId"
              element={<Chat />}
            />

            {/* Individual Item Details */}
            <Route
              path="/items/:itemId"
              element={<ItemDetails />}
            />

            {/* Messages Inbox */}
            <Route
              path="/messages"
              element={<Messages />}
            />

            {/* Individual Chat */}
            <Route
              path="/messages/:conversationId"
              element={<Chat />}
            />


            {/* Authentication Pages */}
            <Route
              path="/signup"
              element={<SignUp />}
            />

            <Route
              path="/signin"
              element={<SignIn />}
            />

            {/* Create Lost / Found Post */}
            <Route
              path="/create-post/:type"
              element={<CreatePost />}
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />

            <Route
              path="/admin/posts"
              element={
                <AdminRoute>
                  <ManagePosts />
                </AdminRoute>
              }
            />

            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <ManageUsers />
                </AdminRoute>
              }
            />

            <Route
              path="/items/:itemId"
              element={<ItemDetails />}
            />

            <Route
              path="/edit-post/:itemId"
              element={<EditPost />}
            />

            {/* 404 - Not Found */}
            <Route
              path="*"
              element={
                <div className="flex min-h-[60vh] items-center justify-center">
                  <h1 className="text-3xl font-bold">
                    404 - Page Not Found
                  </h1>
                </div>
              }
            />

          </Routes>

        </motion.div>
      </AnimatePresence>

    </div>
  );
}

export default App;
