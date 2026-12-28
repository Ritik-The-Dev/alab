import { LoaderCircle } from 'lucide-react';

export default function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="page-loader-mark" aria-hidden="true">
        <LoaderCircle className="spin" size={22} />
      </span>
      <span className="page-loader-label">{label}</span>
    </div>
  );
}
