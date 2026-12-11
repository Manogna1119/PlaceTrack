import AppShell from "./components/AppShell";
import ToastProvider from "./components/ToastProvider";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/components.css";
import "./styles/dashboard.css";
import "./styles/placement-drives.css";
import "./styles/drive-management.css";
import "./styles/student-profile.css";

function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;
