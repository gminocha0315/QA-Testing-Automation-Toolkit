import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import SettingsPage from "./pages/SettingsPage";
import AioTestCreatorPage from "./pages/AioTestCreatorPage";
import LoanDiagnosticPage from "./pages/LoanDiagnosticPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/aio" element={<AioTestCreatorPage />} />
      <Route path="/loan" element={<LoanDiagnosticPage />} />
    </Routes>
  );
}

export default App;
