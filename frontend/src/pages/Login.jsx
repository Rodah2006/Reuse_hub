
import { useState } from "react";
import "./Login.css";
import { apiFetch } from "../api";

function Login({
  onHome,
  onRegister,
  onExplore,
  onCollectors,
  onLoginSuccess,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!email.trim() || !password) {
      setMessage("Please enter your email and password.");
      return;
    }

    setIsLoading(true);

    try {
      const data = await apiFetch("/login/", {
        method: "POST",
        body: {
          email: email.trim(),
          password,
        },
      });

      setMessage("Login successful!");

      if (onLoginSuccess) {
        onLoginSuccess(data.user);
      }
    } catch (error) {
      setMessage(error.message || "Unable to connect to the server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <nav className="navbar">
        <a href="/" className="logo" onClick={(e) => {
          e.preventDefault();
          onHome();
        }}>
          ReUseHub
        </a>

        <div className="nav-links">
          <a href="/explore" onClick={(e) => {
            e.preventDefault();
            onExplore();
          }}>Explore</a>

          <a href="/collectors" onClick={(e) => {
            e.preventDefault();
            onCollectors();
          }}>Find collectors</a>

          <a href="/login" className="active-link">Log in</a>

          <a href="/register" className="signup-btn" onClick={(e) => {
            e.preventDefault();
            onRegister();
          }}>Sign up</a>
        </div>
      </nav>

      <main className="login-content">
        <div className="login-layout">
          <section className="login-visual">
            <div className="login-visual-overlay">
              <span className="login-eyebrow">
                SMALL ACTIONS. BIG DIFFERENCE.
              </span>

              <h1>
                A Greener Tomorrow
                <span>Starts Here.</span>
              </h1>

              <p>
                Give unwanted items a new destination.
                Share, reuse and make a difference in your community.
              </p>

              <div className="login-visual-line">
                Reduce Waste · Reuse More · Connect
              </div>
            </div>
          </section>

          <section className="login-card">
            <div className="login-card-heading">
              <span className="login-welcome-label">
                WELCOME TO REUSEHUB
              </span>

              <h2>Welcome back!</h2>

              <p className="login-subtitle">
                Log in to continue your journey with ReUseHub.
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="login-form-group">
                <label htmlFor="login-email">Email address</label>

                <input
                  id="login-email"
                  type="email"
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="login-form-group">
                <label htmlFor="login-password">Password</label>

                <div style={{ position: "relative" }}>
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ paddingRight: "48px", width: "100%" }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      fontSize: "19px",
                      color: "#52736b",
                      padding: "4px",
                    }}
                  >
                    {showPassword ? "🙈" : "👁"}
                  </button>
                </div>
              </div>

              <div className="forgot-password">
                <a href="#forgot-password">Forgot password?</a>
              </div>

              <button
                type="submit"
                className="login-submit-btn"
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Log in"}
                {!isLoading && <span>→</span>}
              </button>

              {message && (
                <p className="login-message" role="status">
                  {message}
                </p>
              )}
            </form>

            <div className="login-divider">
              <span></span>
              <small>YOUR COMMUNITY AWAITS</small>
              <span></span>
            </div>

            <p className="register-prompt">
              Don't have an account?{" "}
              <a href="/register" onClick={(e) => {
                e.preventDefault();
                onRegister();
              }}>
                Create an account
              </a>
            </p>
          </section>
        </div>
      </main>

      <footer className="footer">
        ReUseHub: give unwanted items a new destination.
      </footer>
    </div>
  );
}

export default Login;
