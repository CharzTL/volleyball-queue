import { CourtView } from "./CourtView.tsx";
import { LookPicker } from "./LookPicker.tsx";

export default function Page() {
  return (
    <main>
      <h1 className="for-screen-readers">Volleyball queue</h1>
      <div className="courts">
        <CourtView title="Court 1" />
        <CourtView title="Court 2" />
      </div>
      <LookPicker />
    </main>
  );
}
