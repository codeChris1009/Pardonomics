// Re-mounted on every route change, so its entry animation doubles as the page transition.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
