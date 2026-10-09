export default function ImageLightbox({ src, alt, onClose }) {
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <button className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-700" onClick={onClose}>
        <i className="ri-close-line text-2xl" />
      </button>
      <img src={src} alt={alt || ""} className="max-h-[85vh] w-auto rounded-lg shadow-2xl" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}
