/** Names and values under each other. What is not known is left out. */
export const Facts = ({ items }: { items: [string, string | null | undefined][] }) => <dl className="facts">{items.flatMap(([name, value]) => (value ? [<div key={name}><dt>{name}</dt><dd>{value}</dd></div>] : []))}</dl>;
