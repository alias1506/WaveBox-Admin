import { BrowserRouter as Router, Routes, Route } from "react-router";
import SignIn from "./pages/SignIn";
import NotFound from "./pages/NotFound";
import UserProfiles from "./pages/UserProfiles";
import Users from "./pages/Users";
import { ProtectedRoute, PublicRoute } from "./components/common/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import { ScrollToTop } from "./components/common/ScrollToTop";
import Home from "./pages/Home";

export default function App() {
  return (
    <>
      <Router>
        <ScrollToTop />
        <Routes>
          {/* Protected Dashboard Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index path="/" element={<Home />} />
              <Route path="/users" element={<Users />} />
              <Route path="/profile" element={<UserProfiles />} />
            </Route>
          </Route>

          {/* Public Auth Routes */}
          <Route element={<PublicRoute />}>
            <Route path="/signin" element={<SignIn />} />
          </Route>

          {/* Fallback Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </>
  );
}
