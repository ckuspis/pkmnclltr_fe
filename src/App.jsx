import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import SearchPage from "./pages/SearchPage";
import CollectionPage from "./pages/CollectionPage";
import ScannerPage from "./pages/ScannerPage";
import LoginPage from "./pages/LoginPage";
import PublicCollectionPage from "./pages/PublicCollectionPage";
import "./App.css";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const [lastSearchUrl, setLastSearchUrl] = useState("/");

  useEffect(() => {
    if (location.pathname === "/") {
      setLastSearchUrl(location.pathname + location.search);
    }
  }, [location]);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-brand">Pok&#233;mon Inventory</div>
        <div className="nav-links">
          <NavLink to={lastSearchUrl} end>Search</NavLink>
          <NavLink to="/collection">Collection</NavLink>
          {/* <NavLink to="/scanner">Scanner</NavLink> */}
          {!loading && (
            user ? (
              <div className="nav-user">
                <span className="nav-username">{user.displayName || user.username}</span>
                <button className="nav-logout" onClick={handleLogout}>Log out</button>
              </div>
            ) : (
              <NavLink to="/login">Log in</NavLink>
            )
          )}
        </div>
      </nav>
      <main className="main">
        <Routes>
          <Route path="/" element={<SearchPage />} />
          <Route path="/login" element={
            user ? <Navigate to="/collection" replace /> : <LoginPage />
          } />
          <Route path="/collection" element={
            <ProtectedRoute><CollectionPage /></ProtectedRoute>
          } />
          <Route path="/scanner" element={
            <ProtectedRoute><ScannerPage /></ProtectedRoute>
          } />
          <Route path="/u/:username/collection" element={<PublicCollectionPage />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
