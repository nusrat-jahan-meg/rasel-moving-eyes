
import AsciiRealEye from "./components/AsciiRealEye";
import image from "./assets/ahobayok.jpg";
import "./App.css";

export default function App() {
  return (
    <main className="app">
      <AsciiRealEye source={image} />
    </main>
  );
}
