import { Link } from 'react-router';
export default function AccessEnded() {
  return (
    <main className="auth-page">
      <section className="review-card">
        <h1>Workspace access ended</h1>
        <p>Your invitation is no longer active.</p>
        <Link to="/sample/today">Explore read-only sample</Link>
      </section>
    </main>
  );
}
