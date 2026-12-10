
import "./Layout.css";

function Sidebar({
  currentPage,
  onHome,
  onExplore,
  onCollectors,
  onListItem,
  onMyHub,
  onMessages,
  onTracking,
  onPayments,
  onLogin,
  onRegister,
  onLogout,
  isLoggedIn,
}) {
  const navigation = [
    { label: "Home", page: "home", action: onHome, icon: "⌂" },
    { label: "Explore", page: "explore", action: onExplore, icon: "⌕" },
    {
      label: "Collectors",
      page: "collectors",
      action: onCollectors,
      icon: "♻",
    },
    {
      label: "List an Item",
      page: "list-item",
      action: onListItem,
      icon: "+",
    },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">ReUseHub</div>

      <div className="sidebar-section">
        <p className="sidebar-heading">MAIN MENU</p>

        {navigation.map((item) => (
          <button
            key={item.page}
            className={`sidebar-link ${
              currentPage === item.page ? "active" : ""
            }`}
            onClick={item.action}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      <div className="sidebar-section">
        <p className="sidebar-heading">YOUR SPACE</p>

        <button
          className={`sidebar-link ${
            currentPage === "myhub" ? "active" : ""
          }`}
          onClick={onMyHub}
        >
          <span className="sidebar-icon">▦</span>
          My Hub
        </button>

        <button
          className={`sidebar-link ${
            currentPage === "messages" ? "active" : ""
          }`}
          onClick={onMessages}
        >
          <span className="sidebar-icon">✉</span>
          Messages
        </button>

        <button
          className={`sidebar-link ${
            currentPage === "tracking" ? "active" : ""
          }`}
          onClick={onTracking}
        >
          <span className="sidebar-icon">📦</span>
          Tracking
        </button>

        <button
          className={`sidebar-link ${
            currentPage === "payments" ? "active" : ""
          }`}
          onClick={onPayments}
        >
          <span className="sidebar-icon">KSh</span>
          Payments
        </button>

        {!isLoggedIn && (
          <>
            <button
              className={`sidebar-link ${
                currentPage === "login" ? "active" : ""
              }`}
              onClick={onLogin}
            >
              <span className="sidebar-icon">↪</span>
              Sign in
            </button>

            <button
              className="sidebar-register"
              onClick={onRegister}
            >
              Create account →
            </button>
          </>
        )}
      </div>

      {isLoggedIn && (
        <div className="sidebar-account">
          <button
            className="sidebar-link logout-link"
            onClick={onLogout}
          >
            <span className="sidebar-icon">↪</span>
            Sign out
          </button>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
