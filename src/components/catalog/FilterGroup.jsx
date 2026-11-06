
export default function FilterGroup({ title, children }) {

  return (
    <div
      className= "border-b py-5 first:pt-0 last:border-none border-white/10"
    >
      <h4
        className= "font-sans text-xs font-semibold uppercase tracking-wide text-white/60"
      >
        {title}
      </h4>
      <div className="mt-3">{children}</div>
    </div>
  );
}
