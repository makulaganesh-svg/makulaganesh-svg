import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { LocationProvider } from "./context/LocationContext";
import { HomePage } from "./pages/HomePage";
import { MapPage } from "./pages/MapPage";
import { SafetyCenterPage } from "./pages/SafetyCenterPage";
import { AssistantPage } from "./pages/AssistantPage";
import { SettingsPage } from "./pages/SettingsPage";
import { FarmerPage } from "./pages/FarmerPage";
import { FamilyPage } from "./pages/FamilyPage";
import { EmergencyPage } from "./pages/EmergencyPage";
import { AdminPage } from "./pages/AdminPage";
import { VillageSearchPage } from "./pages/VillageSearchPage";
import { LoginPage } from "./pages/LoginPage";

export default function App() {
  return (
    <LocationProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/safety" element={<SafetyCenterPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/farmer" element={<FarmerPage />} />
          <Route path="/family" element={<FamilyPage />} />
          <Route path="/emergency" element={<EmergencyPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/search" element={<VillageSearchPage />} />
          <Route path="/login" element={<LoginPage />} />
        </Route>
      </Routes>
    </LocationProvider>
  );
}
