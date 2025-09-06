import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import CreateJoin from "./components/CreateJoin";
import VideoCall from "./components/VideoCall";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreateJoin />} />
        <Route path="/room/:roomId" element={<VideoCall />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;