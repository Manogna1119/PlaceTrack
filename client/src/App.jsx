import AppShell from "./components/AppShell";
import ToastProvider from "./components/ToastProvider";
import "./styles/tokens.css";
import "./styles/layout.css";
import "./styles/components.css";

function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;
