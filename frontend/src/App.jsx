
import { useEffect, useState } from "react";

import Home from "./pages/Home";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Explore from "./pages/Explore";
import ListItem from "./pages/ListItem";
import Collectors from "./pages/Collectors";
import MyHub from "./pages/MyHub";
import Messages from "./pages/Messages";
import Tracking from "./pages/Tracking";
import Payments from "./pages/Payments";

import Layout from "./layout/Layout";
import "./AccountRequired.css";

import { apiFetch } from "./api";

function App() {
  const validPages = [
    "home",
    "register",
    "login",
    "explore",
    "collectors",
    "list-item",
    "myhub",
    "messages",
    "tracking",
    "payments",
    "account-required",
  ];

  const [currentPage, setCurrentPage] = useState(() => {
    const savedPage = sessionStorage.getItem("reUseHubCurrentPage");
    return validPages.includes(savedPage) ? savedPage : "home";
  });

  const [user, setUser] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [selectedContact, setSelectedContact] = useState(null);

  useEffect(() => {
    sessionStorage.setItem("reUseHubCurrentPage", currentPage);
  }, [currentPage]);

  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const data = await apiFetch("/user/");
        const loggedInUser = data?.user || data;

        if (isMounted) {
          setUser(loggedInUser);
          setIsLoggedIn(true);
        }
      } catch (error) {
        if (isMounted) {
          setUser(null);
          setIsLoggedIn(false);
        }
      } finally {
        if (isMounted) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const goHome = () => setCurrentPage("home");
  const goRegister = () => setCurrentPage("register");
  const goLogin = () => setCurrentPage("login");
  const goExplore = () => setCurrentPage("explore");
  const goCollectors = () => setCurrentPage("collectors");

  function goListItem() {
    setCurrentPage(isLoggedIn ? "list-item" : "account-required");
  }

  function goMyHub() {
    setCurrentPage(isLoggedIn ? "myhub" : "account-required");
  }

  function goMessages() {
    setCurrentPage(isLoggedIn ? "messages" : "account-required");
  }

  function goTracking() {
    setCurrentPage(isLoggedIn ? "tracking" : "account-required");
  }

  function goPayments() {
    setCurrentPage(isLoggedIn ? "payments" : "account-required");
  }

  function handleLoginSuccess(loggedInUser) {
    const actualUser = loggedInUser?.user || loggedInUser;

    setUser(actualUser);
    setIsLoggedIn(true);
    setCurrentPage("home");
  }

  async function handleLogout() {
    try {
      await apiFetch("/logout/", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setUser(null);
      setIsLoggedIn(false);
      setSelectedContact(null);
      setCurrentPage("home");
    }
  }

  // Open a conversation with a selected collector or item owner.
  function handleContactSeller(item) {
    console.log("Message button clicked:", item);
    console.log("Current logged-in user:", user);

    if (!isLoggedIn) {
      console.warn("User is not logged in.");
      setCurrentPage("account-required");
      return;
    }

    if (!item) {
      console.error("No collector or item was provided.");
      return;
    }

    const currentUserId = user?.id ?? user?.user_id;
    const recipientId = item.owner_id ?? item.user_id;

    if (!recipientId) {
      console.error("Recipient user ID is missing:", item);
      return;
    }

    // Prevent users from starting a conversation with themselves.
    if (
      currentUserId != null &&
      String(recipientId) === String(currentUserId)
    ) {
      console.warn("You cannot start a conversation with your own account.");
      return;
    }

    const contact = {
      ...item,
      owner_id: recipientId,
      owner_name: item.owner_name || item.name,
      isCollector: Boolean(item.isCollector),
    };

    setSelectedContact(contact);
    setCurrentPage("messages");

    console.log("Opening Messages for:", contact);
  }

  if (checkingSession) {
    return (
      <div className="app-loading">
        Loading ReUseHub...
      </div>
    );
  }

  return (
    <Layout
      currentPage={currentPage}
      onHome={goHome}
      onExplore={goExplore}
      onCollectors={goCollectors}
      onDashboard={goMyHub}
      onMyHub={goMyHub}
      onListItem={goListItem}
      onMessages={goMessages}
      onTracking={goTracking}
      onPayments={goPayments}
      onLogin={goLogin}
      onRegister={goRegister}
      onLogout={handleLogout}
      isLoggedIn={isLoggedIn}
      user={user}
    >
      {currentPage === "home" && (
        <Home
          onExplore={goExplore}
          onCollectors={goCollectors}
          onListItem={goListItem}
          onRegister={goRegister}
        />
      )}

      {currentPage === "register" && (
        <Register
          onRegisterSuccess={handleLoginSuccess}
          onLogin={goLogin}
        />
      )}

      {currentPage === "login" && (
        <Login
          onLoginSuccess={handleLoginSuccess}
          onRegister={goRegister}
        />
      )}

      {currentPage === "explore" && (
        <Explore
          user={user}
          onListItem={goListItem}
          onMessages={goMessages}
          onPayments={goPayments}
          onTracking={goTracking}
        />
      )}

      {currentPage === "list-item" && isLoggedIn && (
        <ListItem
          onHome={goHome}
          onExplore={goExplore}
          onCollectors={goCollectors}
          onDashboard={goMyHub}
          onListItem={goListItem}
          onLogout={handleLogout}
        />
      )}

      {currentPage === "collectors" && (
        <Collectors
          user={user}
          onContactSeller={handleContactSeller}
        />
      )}

      {currentPage === "myhub" && isLoggedIn && (
        <MyHub
          user={user}
          onHome={goHome}
          onExplore={goExplore}
          onListItem={goListItem}
          onMessages={goMessages}
        />
      )}

      {currentPage === "messages" && isLoggedIn && (
        <Messages
          user={user}
          initialContact={selectedContact}
          onContactHandled={() => setSelectedContact(null)}
          onHome={goHome}
          onExplore={goExplore}
        />
      )}

      {currentPage === "tracking" && isLoggedIn && (
        <Tracking user={user} />
      )}

      {currentPage === "payments" && isLoggedIn && (
        <Payments user={user} />
      )}

      {currentPage === "account-required" && (
        <section className="account-required">
          <div className="account-welcome-card">
            <div className="account-icon">
              <span>♻</span>
            </div>

            <span className="account-eyebrow">
              WELCOME TO REUSEHUB
            </span>

            <h2>Your community starts here.</h2>

            <p>
              Sign in or create an account to manage your items,
              connect with collectors and keep track of your
              reuse activities.
            </p>

            <div className="account-actions">
              <button
                className="account-signin-btn"
                type="button"
                onClick={goLogin}
              >
                Sign In
              </button>

              <button
                className="account-register-btn"
                type="button"
                onClick={goRegister}
              >
                Create Account
              </button>
            </div>

            <div className="account-bottom-text">
              Give unwanted items a new life. Be part of the change.
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
}

export default App;
