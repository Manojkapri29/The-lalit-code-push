import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import UploadCV from "@/pages/UploadCV";
import Candidates from "@/pages/Candidates";
import Interview from "@/pages/Interview";
import { Toaster } from "@/components/ui/sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="upload" element={<UploadCV />} />
            <Route path="candidates" element={<Candidates />} />
            <Route path="interview/:candidateId" element={<Interview />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;