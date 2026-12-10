
import Sidebar from "./Sidebar";
import "./Layout.css";

function Layout({
  children,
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
  return (
    <div className="app-layout">
      <Sidebar
        currentPage={currentPage}
        onHome={onHome}
        onExplore={onExplore}
        onCollectors={onCollectors}
        onListItem={onListItem}
        onMyHub={onMyHub}
        onMessages={onMessages}
        onTracking={onTracking}
        onPayments={onPayments}
        onLogin={onLogin}
        onRegister={onRegister}
        onLogout={onLogout}
        isLoggedIn={isLoggedIn}
      />

      <div className="layout-main">
        <header className="layout-header">
          <div className="header-account">
            {isLoggedIn
              ? "Welcome to ReUseHub"
              : "Welcome to our community"}
          </div>
        </header>

        <main className="layout-content">{children}</main>
      </div>
    </div>
  );
}

export default Layout;
