import ApiHealthCheck from "./components/ApiHealthCheck";
import "./styles/app.css";

function App() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <span className="brand-mark" aria-hidden="true">
          P
        </span>
        <div>
          <p className="eyebrow">Campus placements</p>
          <h1>PlaceTrack</h1>
        </div>
      </header>
      <ApiHealthCheck />
      <footer>Frontend connectivity check</footer>
    </main>
  );
}

export default App;
