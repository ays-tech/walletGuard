export default function NotFound() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
      <div style={{ fontSize: 64, opacity: 0.2 }}>404</div>
      <div style={{ fontFamily: "var(--font-mono)", color: "var(--text-muted)" }}>Page not found</div>
      <a href="/" style={{ color: "var(--accent)", textDecoration: "none", fontFamily: "var(--font-mono)", fontSize: 14 }}>← Back home</a>
    </div>
  );
}
