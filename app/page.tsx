import { CourtView } from "./CourtView.tsx";

export default function Page() {
  return (
    <main className="courts">
      <h1 className="for-screen-readers">Volleyball queue</h1>
      <CourtView title="Court 1" />
      <CourtView title="Court 2" />
    </main>
  );
}
