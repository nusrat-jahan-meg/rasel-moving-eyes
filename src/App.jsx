

import { useState } from "react";
import AsciiRealEye from "./components/AsciiRealEye";

import eyeImage from "./assets/eye.png";
import eyeVideo from "./assets/eyesvideo.mp4";

export default function App() {

  const [mode, setMode] = useState("image");

  return (
    <div>

      <div style={{
        display: "flex",
        justifyContent: "center",
        gap: "15px",
        padding: "20px",
        background: "#050505"
      }}>

        <button onClick={() => setMode("image")}>
          IMAGE MODE
        </button>

        <button onClick={() => setMode("video")}>
          VIDEO MODE
        </button>

      </div>

      <AsciiRealEye
        source={mode === "image" ? eyeImage : eyeVideo}
        type={mode}
      />

    </div>
  );
}

