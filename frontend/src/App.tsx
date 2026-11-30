import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./layouts/AppLayout";
import DashboardPage from "./pages/app/DashboardPage";
import ClassificationPage from "./pages/app/ClassificationPage";
import DetectionPage from "./pages/app/DetectionPage";
import HistoryPage from "./pages/app/HistoryPage";
import DiseasePage from "./pages/app/DiseasePage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/classification" element={<ClassificationPage />} />
          <Route path="/detection" element={<DetectionPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/disease" element={<DiseasePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
