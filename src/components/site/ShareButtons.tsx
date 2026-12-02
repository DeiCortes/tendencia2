import { MessageCircle } from "lucide-react";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.4V14h2.8v8h3.3z" />
    </svg>
  );
}

export default function ShareButtons({ url, title }: { url: string; title: string }) {
  const wa = `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
  const fb = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const base =
    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90";

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-xs font-bold uppercase tracking-widest text-neutral-500">Compartir</span>
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${base} bg-[#25D366]`}>
        <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp
      </a>
      <a href={fb} target="_blank" rel="noopener noreferrer" className={`${base} bg-[#1877F2]`}>
        <FacebookIcon className="h-4 w-4" /> Facebook
      </a>
    </div>
  );
}
