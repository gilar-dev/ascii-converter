import ImageInput from "./components/ImageInput";
import AsciiController from "./components/AsciiController";
import AsciiPreview from "./components/AsciiPreview";
import AsciiExporter from "./components/AsciiExporter";

export default function App() {
  return (
    <div>
      <aside>
        <h1>Ascii Converter</h1>
        <ImageInput />
        <AsciiController />
      </aside>
      <main>
        <AsciiPreview />
        <AsciiExporter />
      </main>
    </div>
  );
}