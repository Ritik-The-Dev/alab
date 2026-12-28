import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Brand({ light = false }) {
  return (
    <Link to="/" className={`brand${light ? ' brand--light' : ''}`} aria-label="Alab Task Tracker home">
      <span className="brand-mark" aria-hidden="true">
        <Check size={17} strokeWidth={3.2} />
      </span>
      <span className="brand-wordmark">
        <strong>Alab</strong>
        <span>Task Tracker</span>
      </span>
    </Link>
  );
}
