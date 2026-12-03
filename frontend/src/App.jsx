import { Navigate, Route, Routes } from "react-router-dom";
import { USE_MOCK } from "./api";
import { useAuth } from "./context/AuthContext";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

import GigBrowsePage from "./pages/GigBrowsePage";
import GigDetailPage from "./pages/GigDetailPage";
import BookingsPage from "./pages/BookingsPage";
 
import GigFormPage from "./pages/GigFormPage";
import DashboardPage from "./pages/DashboardPage";

export default function App() {
  const { user } = useAuth();
  const home = !user ? "/login" : user.role === "freelancer" ? "/dashboard" : "/gigs";

  return (
    <>
      <NavBar />
      {USE_MOCK && (
        <p className="mock-banner">Mock mode: showing sample data, not the live API.</p>
      )}
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to={home} replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/*for any signed in user*/}
          <Route path="/gigs" element={<ProtectedRoute><GigBrowsePage /></ProtectedRoute>} />
          <Route path="/gigs/:id" element={<ProtectedRoute><GigDetailPage /></ProtectedRoute>} />
          <Route path="/bookings" element={<ProtectedRoute><BookingsPage /></ProtectedRoute>} />

          {/*for freelancers only*/}
          <Route path="/gigs/new" element={<ProtectedRoute roles={["freelancer"]}><GigFormPage /></ProtectedRoute>} />
          <Route path="/gigs/:id/edit" element={<ProtectedRoute roles={["freelancer"]}><GigFormPage /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute roles={["freelancer"]}><DashboardPage /></ProtectedRoute>} />
 

          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
